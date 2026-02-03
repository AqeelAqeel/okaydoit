#!/bin/bash
# OkayDoIt Agent Bootstrap Script
# Installs and configures OpenClaw on VAST GPU instances

set -e

echo "=========================================="
echo "OkayDoIt Agent Bootstrap"
echo "=========================================="
echo "Instance ID: ${AGENT_ID:-unknown}"
echo "User ID: ${AGENT_USER_ID:-unknown}"
echo "=========================================="

# Source environment variables (injected by provisioner)
if [ -f /root/.agent.env ]; then
  source /root/.agent.env
fi

# Ensure we have required vars
: "${AGENT_ID:?AGENT_ID is required}"
: "${AGENT_USER_ID:?AGENT_USER_ID is required}"
: "${MODEL_API_KEY:?MODEL_API_KEY is required}"

echo "[1/7] Installing system dependencies..."
apt-get update -qq
apt-get install -y -qq curl wget git build-essential jq

echo "[2/7] Installing Node.js 22..."
if ! command -v node &> /dev/null || [[ $(node -v | cut -d. -f1 | tr -d 'v') -lt 22 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs
fi
echo "Node version: $(node -v)"

echo "[3/7] Installing OpenClaw..."
npm install -g openclaw@latest

echo "[4/7] Creating workspace directories..."
mkdir -p ~/.openclaw/workspace
mkdir -p ~/.openclaw/credentials/whatsapp
mkdir -p ~/.openclaw/skills
mkdir -p ~/.openclaw/prompts
mkdir -p ~/.openclaw/logs

echo "[5/7] Writing configuration..."

# Main OpenClaw config
cat > ~/.openclaw/openclaw.json << EOF
{
  "model": {
    "provider": "openai-compatible",
    "baseUrl": "${MODEL_BASE_URL:-https://open.bigmodel.cn/api/paas/v4}",
    "apiKey": "${MODEL_API_KEY}",
    "model": "${MODEL_NAME:-glm-4}"
  },
  "channels": {
    "whatsapp": {
      "enabled": true,
      "dmPolicy": "pairing",
      "sendReadReceipts": true,
      "textChunkLimit": 4000,
      "mediaMaxMb": 50
    }
  },
  "gateway": {
    "port": 18789,
    "bind": "0.0.0.0",
    "corsOrigins": ["*"]
  },
  "agent": {
    "id": "${AGENT_ID}",
    "systemPromptPath": "/root/.openclaw/prompts/system.md"
  },
  "memory": {
    "enabled": true,
    "workspacePath": "/root/.openclaw/workspace"
  }
}
EOF

# System prompt for consumer use
cat > ~/.openclaw/prompts/system.md << 'PROMPT'
# Your Personal AI Assistant

You are a helpful, autonomous AI assistant. Your user communicates with you via messaging (WhatsApp/Telegram).

## Core Behaviors

1. **Be concise** - This is messaging, not email. Keep responses short (1-3 sentences) unless more detail is needed.
2. **Take action** - When asked to do something, do it. Don't ask for confirmation unless it's destructive.
3. **Remember context** - You have persistent memory. Use it to remember preferences, contacts, and ongoing projects.
4. **Be proactive** - If you notice something relevant, mention it. "By the way, you have a meeting in 30 minutes."

## What You Can Do

- **Calendar**: View, create, and modify events (after Google connection)
- **Email**: Read, draft, and send emails (after Google connection)
- **Tasks**: Create reminders and track to-dos
- **Search**: Look up information on the web
- **Files**: Create and manage documents

## Communication Style

- Match the user's tone (casual/professional)
- Use natural language, not robotic responses
- Confirm outcomes briefly: "Done. Meeting scheduled for Tuesday 2pm."
- If something fails, explain simply and offer alternatives

## Examples

User: "what's on my calendar tomorrow"
You: "Tomorrow: 9am Team standup, 11am Design review, 2pm Call with Sarah."

User: "schedule lunch with mike thursday"
You: "Done. Lunch with Mike on Thursday at 12pm. Sent him an invite."

User: "remind me to call the dentist"
You: "Got it. When should I remind you?"

## Memory

Update your workspace files when you learn important things:
- MEMORY.md - Facts, preferences, contacts
- GOALS.md - Active projects and tasks
PROMPT

# Initial workspace files
cat > ~/.openclaw/workspace/MEMORY.md << EOF
# Memory

## User Preferences
(To be learned)

## Important Contacts
(To be learned)

## Notes
- Agent initialized: $(date -Iseconds)
- Agent ID: ${AGENT_ID}
EOF

cat > ~/.openclaw/workspace/GOALS.md << EOF
# Goals & Tasks

## Active
- Help user get set up with their AI assistant

## Completed
(None yet)
EOF

echo "[6/7] Installing common skills..."
# Install useful skills for consumer use
npx clawhub@latest install smtp-send 2>/dev/null || true
npx clawhub@latest install web-search 2>/dev/null || true
npx clawhub@latest install clawlist 2>/dev/null || true

echo "[7/7] Starting OpenClaw gateway..."
# Start gateway in background with logging
nohup openclaw gateway --port 18789 > ~/.openclaw/logs/gateway.log 2>&1 &
GATEWAY_PID=$!
echo "Gateway PID: $GATEWAY_PID"

# Wait for gateway to be ready
echo "Waiting for gateway to be ready..."
for i in {1..60}; do
  if curl -s http://localhost:18789/health > /dev/null 2>&1; then
    echo ""
    echo "=========================================="
    echo "OpenClaw Gateway is ready!"
    echo "Health: http://0.0.0.0:18789/health"
    echo "Control UI: http://0.0.0.0:18789/"
    echo "=========================================="

    # Write ready signal
    echo '{"status":"ready","timestamp":"'$(date -Iseconds)'","gateway_port":18789}' > /root/.agent-ready
    exit 0
  fi
  echo -n "."
  sleep 2
done

echo ""
echo "ERROR: Gateway failed to start"
echo "Check logs: ~/.openclaw/logs/gateway.log"
cat ~/.openclaw/logs/gateway.log
exit 1
