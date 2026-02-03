# OkayDoIt Agent Container
# This runs OpenClaw for a single user

FROM node:22-slim

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install OpenClaw globally
RUN npm install -g openclaw@latest

# Create workspace directories
RUN mkdir -p /root/.openclaw/workspace \
    && mkdir -p /root/.openclaw/credentials \
    && mkdir -p /root/.openclaw/skills \
    && mkdir -p /root/.openclaw/prompts \
    && mkdir -p /root/.openclaw/logs

# Copy default configuration and prompts
COPY config/openclaw.json /root/.openclaw/openclaw.json
COPY prompts/system.md /root/.openclaw/prompts/system.md

# Copy startup script
COPY start.sh /root/start.sh
RUN chmod +x /root/start.sh

# Default port for OpenClaw gateway
ENV PORT=18789

EXPOSE 18789

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
    CMD curl -f http://localhost:18789/health || exit 1

CMD ["/root/start.sh"]
