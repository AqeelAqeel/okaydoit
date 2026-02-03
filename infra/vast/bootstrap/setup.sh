#!/bin/bash
# OkayDoIt Agent Bootstrap Script
# This runs on fresh GPU instances to set up the agent environment

set -e

echo "=========================================="
echo "OkayDoIt Agent Bootstrap"
echo "=========================================="

# Source environment variables (injected by provisioner)
if [ -f /root/.agent.env ]; then
  source /root/.agent.env
fi

echo "[1/6] Creating workspace directories..."
mkdir -p ~/.openclaw/workspace
mkdir -p ~/.openclaw/logs
mkdir -p ~/.openclaw/skills

echo "[2/6] Installing dependencies..."
# Check if Node.js is installed
if ! command -v node &> /dev/null; then
  echo "Installing Node.js..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

# Check if OpenClaw is installed
if ! command -v openclaw &> /dev/null; then
  echo "Installing OpenClaw..."
  npm install -g openclaw
fi

echo "[3/6] Writing configuration..."
# Config is written by the provisioner via the bootstrap generator
# This is a fallback default config
if [ ! -f ~/.openclaw/openclaw.json ]; then
  cat > ~/.openclaw/openclaw.json << 'EOF'
{
  "model": {
    "provider": "glm",
    "apiKey": "${AGENT_MODEL_API_KEY}"
  },
  "agent": {
    "id": "${AGENT_ID}",
    "systemPromptPath": "~/.openclaw/workspace/SYSTEM_PROMPT.md"
  },
  "server": {
    "port": 8080,
    "host": "0.0.0.0"
  }
}
EOF
fi

echo "[4/6] Setting up workspace files..."
# Create default workspace files if not present
if [ ! -f ~/.openclaw/workspace/IDENTITY.md ]; then
  cat > ~/.openclaw/workspace/IDENTITY.md << EOF
# Agent Identity

Agent ID: ${AGENT_ID:-unknown}
User ID: ${AGENT_USER_ID:-unknown}
Initialized: $(date -Iseconds)
EOF
fi

if [ ! -f ~/.openclaw/workspace/MEMORY.md ]; then
  cat > ~/.openclaw/workspace/MEMORY.md << 'EOF'
# Memory

This file stores persistent information across conversations.

## User Preferences

(None recorded yet)

## Important Contacts

(None recorded yet)

## Context

(None recorded yet)
EOF
fi

if [ ! -f ~/.openclaw/workspace/GOALS.md ]; then
  cat > ~/.openclaw/workspace/GOALS.md << 'EOF'
# Goals

Current objectives and priorities.

## Active

- Help the user accomplish their tasks efficiently
- Be proactive and autonomous
- Maintain context across conversations

## Completed

(None yet)
EOF
fi

echo "[5/6] Starting OpenClaw gateway..."
# Expand environment variables in config
envsubst < ~/.openclaw/openclaw.json > ~/.openclaw/openclaw.json.tmp
mv ~/.openclaw/openclaw.json.tmp ~/.openclaw/openclaw.json

# Start the agent in the background
nohup openclaw serve --config ~/.openclaw/openclaw.json > ~/.openclaw/logs/agent.log 2>&1 &

echo "[6/6] Waiting for agent to be ready..."
for i in {1..60}; do
  if curl -s http://localhost:8080/health > /dev/null 2>&1; then
    echo ""
    echo "=========================================="
    echo "Agent is ready!"
    echo "Health endpoint: http://localhost:8080/health"
    echo "Chat endpoint: http://localhost:8080/chat"
    echo "=========================================="
    exit 0
  fi
  echo -n "."
  sleep 2
done

echo ""
echo "ERROR: Agent failed to start within timeout"
echo "Check logs at ~/.openclaw/logs/agent.log"
exit 1
