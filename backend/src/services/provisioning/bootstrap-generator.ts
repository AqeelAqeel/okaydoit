/**
 * Generates the bootstrap script that runs on fresh GPU instances.
 * This script sets up OpenClaw, configures the agent, and starts services.
 */

export interface BootstrapConfig {
  userId: string;
  agentId: string;
  modelProvider: 'glm' | 'kimi' | 'anthropic';
  modelApiKey: string;
  integrations: {
    whatsapp?: { phoneNumberId: string; accessToken: string };
    google?: { accessToken: string; refreshToken: string };
  };
  systemPrompt: string;
  workspaceFiles: Record<string, string>; // filename -> content
}

export function generateBootstrapScript(cfg: BootstrapConfig): string {
  const envVars = buildEnvVars(cfg);
  const workspaceSetup = buildWorkspaceSetup(cfg.workspaceFiles);

  return `#!/bin/bash
set -e

echo "[bootstrap] Starting agent setup for ${cfg.agentId}"

# Write environment config
cat > /root/.agent.env << 'ENVEOF'
${envVars}
ENVEOF

# Create workspace directories
mkdir -p ~/.openclaw/workspace
mkdir -p ~/.openclaw/logs

# Write workspace files
${workspaceSetup}

# Write OpenClaw config
cat > ~/.openclaw/openclaw.json << 'CONFIGEOF'
{
  "model": {
    "provider": "${cfg.modelProvider}",
    "apiKey": "$AGENT_MODEL_API_KEY"
  },
  "agent": {
    "id": "${cfg.agentId}",
    "systemPromptPath": "~/.openclaw/workspace/SYSTEM_PROMPT.md"
  },
  "server": {
    "port": 8080,
    "host": "0.0.0.0"
  },
  "integrations": {
    "whatsapp": ${cfg.integrations.whatsapp ? 'true' : 'false'},
    "google": ${cfg.integrations.google ? 'true' : 'false'}
  }
}
CONFIGEOF

# Install/update OpenClaw if needed
if ! command -v openclaw &> /dev/null; then
  echo "[bootstrap] Installing OpenClaw..."
  npm install -g openclaw
fi

# Start the agent gateway
echo "[bootstrap] Starting OpenClaw gateway..."
source /root/.agent.env
openclaw serve --config ~/.openclaw/openclaw.json &

# Wait for health
echo "[bootstrap] Waiting for agent to be ready..."
for i in {1..30}; do
  if curl -s http://localhost:8080/health > /dev/null 2>&1; then
    echo "[bootstrap] Agent is ready!"
    exit 0
  fi
  sleep 2
done

echo "[bootstrap] ERROR: Agent failed to start"
exit 1
`;
}

function buildEnvVars(cfg: BootstrapConfig): string {
  const vars: string[] = [
    `AGENT_ID="${cfg.agentId}"`,
    `AGENT_USER_ID="${cfg.userId}"`,
    `AGENT_MODEL_API_KEY="${cfg.modelApiKey}"`,
  ];

  if (cfg.integrations.whatsapp) {
    vars.push(`WHATSAPP_PHONE_NUMBER_ID="${cfg.integrations.whatsapp.phoneNumberId}"`);
    vars.push(`WHATSAPP_ACCESS_TOKEN="${cfg.integrations.whatsapp.accessToken}"`);
  }

  if (cfg.integrations.google) {
    vars.push(`GOOGLE_ACCESS_TOKEN="${cfg.integrations.google.accessToken}"`);
    vars.push(`GOOGLE_REFRESH_TOKEN="${cfg.integrations.google.refreshToken}"`);
  }

  return vars.join('\n');
}

function buildWorkspaceSetup(files: Record<string, string>): string {
  return Object.entries(files)
    .map(([filename, content]) => {
      const escapedContent = content.replace(/'/g, "'\\''");
      return `cat > ~/.openclaw/workspace/${filename} << 'FILEEOF'
${escapedContent}
FILEEOF`;
    })
    .join('\n\n');
}
