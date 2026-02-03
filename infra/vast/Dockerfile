# OkayDoIt Golden Image
# Base image for all agent instances on VAST.ai

FROM nvidia/cuda:12.2.0-runtime-ubuntu22.04

# Prevent interactive prompts during package installation
ENV DEBIAN_FRONTEND=noninteractive

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    git \
    build-essential \
    gettext-base \
    && rm -rf /var/lib/apt/lists/*

# Install Node.js 20.x
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs

# Install OpenClaw globally
RUN npm install -g openclaw

# Create openclaw directories
RUN mkdir -p /root/.openclaw/workspace \
    && mkdir -p /root/.openclaw/logs \
    && mkdir -p /root/.openclaw/skills

# Copy default configuration
COPY config/openclaw.default.json /root/.openclaw/openclaw.json
COPY prompts/ /root/.openclaw/prompts/

# Copy bootstrap script
COPY bootstrap/setup.sh /root/bootstrap.sh
RUN chmod +x /root/bootstrap.sh

# Expose the agent port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
    CMD curl -f http://localhost:8080/health || exit 1

# Default command - run bootstrap then keep container alive
CMD ["/bin/bash", "-c", "/root/bootstrap.sh && tail -f /root/.openclaw/logs/agent.log"]
