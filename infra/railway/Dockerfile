# OkayDoIt Agent Container for Railway
# Simpler version - no GPU needed (AI runs on OpenAI's servers)

FROM node:20-slim

# Install curl for health checks
RUN apt-get update && apt-get install -y curl gettext-base && rm -rf /var/lib/apt/lists/*

# Install OpenClaw globally
RUN npm install -g openclaw

# Create directories
RUN mkdir -p /root/.openclaw/workspace /root/.openclaw/logs /root/.openclaw/skills

# Copy configuration and scripts
COPY config/openclaw.json /root/.openclaw/openclaw.json
COPY bootstrap.sh /root/bootstrap.sh
RUN chmod +x /root/bootstrap.sh

# Port that OpenClaw listens on
ENV PORT=18789
EXPOSE 18789

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
    CMD curl -f http://localhost:18789/health || exit 1

# Run bootstrap then keep alive
CMD ["/bin/bash", "-c", "/root/bootstrap.sh"]
