#!/bin/bash
# OkayDoIt Agent Bootstrap for Railway

set -e

echo "=========================================="
echo "OkayDoIt Agent Starting"
echo "Agent ID: ${AGENT_ID:-not-set}"
echo "=========================================="

# Create workspace files
mkdir -p ~/.openclaw/workspace

cat > ~/.openclaw/workspace/IDENTITY.md << EOF
# Agent Identity
Agent ID: ${AGENT_ID:-unknown}
User ID: ${AGENT_USER_ID:-unknown}
Started: $(date -Iseconds)
EOF

cat > ~/.openclaw/workspace/MEMORY.md << 'EOF'
# Memory
Persistent information across conversations.

## User Preferences
(None yet)

## Important Context
(None yet)
EOF

cat > ~/.openclaw/workspace/GOALS.md << 'EOF'
# Goals

## Active
- Help user accomplish tasks efficiently
- Be proactive and autonomous

## Completed
(None yet)
EOF

# Expand environment variables in config
envsubst < ~/.openclaw/openclaw.json > ~/.openclaw/openclaw.json.tmp
mv ~/.openclaw/openclaw.json.tmp ~/.openclaw/openclaw.json

echo "Starting OpenClaw on port ${PORT:-18789}..."

# Run OpenClaw (foreground, so Railway can see logs)
exec openclaw serve --config ~/.openclaw/openclaw.json
