#!/bin/bash
# OkayDoIt Agent Startup Script

set -e

echo "=========================================="
echo "OkayDoIt Agent Starting"
echo "Agent ID: ${AGENT_ID:-unknown}"
echo "=========================================="

# Substitute environment variables in config
envsubst < /root/.openclaw/openclaw.json > /root/.openclaw/openclaw.json.tmp
mv /root/.openclaw/openclaw.json.tmp /root/.openclaw/openclaw.json

# Initialize workspace files if not present
if [ ! -f /root/.openclaw/workspace/MEMORY.md ]; then
  cat > /root/.openclaw/workspace/MEMORY.md << EOF
# Memory

## User Preferences
(Learning...)

## Contacts
(None yet)

## Notes
- Agent started: $(date -Iseconds)
EOF
fi

if [ ! -f /root/.openclaw/workspace/GOALS.md ]; then
  cat > /root/.openclaw/workspace/GOALS.md << EOF
# Goals & Tasks

## Active
- Help user get started

## Completed
(None yet)
EOF
fi

# Start OpenClaw gateway
echo "Starting OpenClaw gateway on port ${PORT:-18789}..."
exec openclaw gateway --port ${PORT:-18789}
