# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

OkayDoIt is a managed AI agent compute platform. Users provision personal AI assistants that run on GPU instances (via VAST.ai) and interact through WhatsApp/Telegram. The platform leverages OpenClaw's native gateway for channel integration rather than building custom integrations.

## Commands

```bash
# Development (starts both backend and site concurrently)
npm run dev

# Individual workspaces
npm run dev:backend          # Backend only (tsx watch, port 3001)
npm run dev:site             # Site only (Vite, port 3002)

# Build & Test
npm run build                # Build all workspaces
npm run lint                 # Lint all workspaces
npm run test                 # Test all workspaces (vitest)

# Single test file
npm run test --workspace=backend -- path/to/test.ts
```

## Architecture

```
User's Phone (WhatsApp/Telegram)
        ↓ QR scan
[VAST GPU Instance]
├── OpenClaw Gateway (:18789)    # Handles WhatsApp/Telegram natively
├── AI Model (GLM-4)
└── Skills (email, calendar, tasks)
        ↑ WebSocket/status polling
[OkayDoIt Backend]             # Instance provisioning, QR streaming, billing
        ↑
[Web App]                        # Onboarding, dashboard, quick actions
```

**Key insight**: OpenClaw handles channels natively. We don't build WhatsApp/Telegram integration—we leverage OpenClaw's built-in gateway and stream the QR code to our web UI.

## Monorepo Structure

- **backend/** - Fastify API server (Node.js, TypeScript, ESM)
  - `src/api/` - Route handlers (agents, provisioning, channels, webhooks)
  - `src/services/` - Business logic (AgentService, VastService, InstanceControl)
  - `src/config/` - Configuration loader

- **site/** - React 19 + Vite frontend (marketing + app)
  - `src/pages/` - Home, Blog, and `/app/*` routes (Onboarding, Dashboard)
  - `src/components/` - Landing sections, layout, blog components
  - TailwindCSS for styling
  - Deployed to Vercel at okaydoit.vercel.app

- **infra/vast/** - Infrastructure for GPU instances
  - `Dockerfile` - Golden image for VAST instances
  - `bootstrap/setup.sh` - Instance initialization script
  - `config/openclaw.default.json` - Agent configuration template

## Key Flows

**Instance Provisioning**: AgentService → VastService (VAST API) → GPU instance created → bootstrap script installs OpenClaw → polls `/health` until ready

**WhatsApp Connection**: Web UI → backend `POST /api/agents/:id/channels/whatsapp/login` → InstanceControl runs `openclaw channels login` on instance → streams QR back to web → user scans → session stored in `~/.openclaw/credentials/whatsapp/`

## Environment Variables

Copy `.env.example` to `.env`. Required:
- `VAST_API_KEY` - VAST.ai API key for GPU provisioning
- `GLM_API_KEY` - Model provider for agents

## GPU Tiers

- **Trial**: RTX 3060/3070, aggressive idle sleep
- **Core**: RTX 3090/4080, smart sleep (30min idle)
- **Pro**: RTX 4090/A100/H100, always-on option
