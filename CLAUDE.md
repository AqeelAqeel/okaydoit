# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

OkayDoIt is a managed AI agent compute platform. Users provision personal AI assistants that run on GPU instances (via VAST.ai) and interact through WhatsApp/Telegram. The platform leverages OpenClaw's native gateway for channel integration rather than building custom integrations.

## Core Concept: Two Pillars

### Pillar 1: Managed Computers with 24/7 Agents

Each user gets their own **persistent compute instance** running their personal AI agent. This is the core product:

- **Always-on**: The agent runs 24/7, not just when the user opens an app
- **Managed infrastructure**: Users don't deal with servers, Docker, or deployment—we handle it
- **Personal compute**: Each agent has its own isolated environment with persistent memory, files, and state
- **OpenClaw-powered**: The agent runtime is OpenClaw, which handles AI model access, tool execution, and channel integrations

The compute backend is transitioning from VAST.ai (GPU) to Railway (CPU-based, simpler) since the AI models run on external APIs (OpenAI, Anthropic) rather than locally.

### Pillar 2: Web App for Onboarding & Management

The web app serves critical functions beyond just a dashboard:

1. **Onboarding flow**: Guide users through account creation, agent provisioning, and initial setup
2. **WhatsApp/Telegram linking**: Stream the QR code from OpenClaw's gateway to the web UI so users can scan and link their messaging accounts—this is the **primary interface to the agent**
3. **Personalization UX**: Configure agent behavior, integrations, and preferences
4. **Quick actions**: Web-based commands and status checks when messaging isn't convenient
5. **Billing & subscription management**: Handle payments via Stripe

**Critical insight**: The WhatsApp QR code flow is the gateway to the entire product. Without it, users can't communicate with their agent. The web app's primary job in onboarding is to get users through this linking step successfully.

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
[Railway Container]              # (transitioning from VAST GPU instances)
├── OpenClaw Gateway (:18789)    # Handles WhatsApp/Telegram natively
├── AI via API (OpenAI/Anthropic)
└── Skills (email, calendar, tasks)
        ↑ WebSocket/status polling
[OkayDoIt Backend]               # Instance provisioning, QR streaming, billing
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

- **infra/vast/** - Infrastructure for GPU instances (legacy)
  - `Dockerfile` - Golden image for VAST instances
  - `bootstrap/setup.sh` - Instance initialization script
  - `config/openclaw.default.json` - Agent configuration template

- **infra/railway/** - Infrastructure for Railway deployment (current focus)
  - `Dockerfile` - Container image for Railway (CPU-based, no GPU)
  - `bootstrap.sh` - Instance initialization with workspace setup
  - `config/openclaw.json` - Agent configuration template

## Key Flows

**Instance Provisioning**: AgentService → VastService (VAST API) → GPU instance created → bootstrap script installs OpenClaw → polls `/health` until ready

**WhatsApp Connection**: Web UI → backend `POST /api/agents/:id/channels/whatsapp/login` → InstanceControl runs `openclaw channels login` on instance → streams QR back to web → user scans → session stored in `~/.openclaw/credentials/whatsapp/`

## Environment Variables

Copy `.env.example` to `.env`. Required:
- `VAST_API_KEY` - VAST.ai API key for GPU provisioning
- `GLM_API_KEY` - Model provider for agents

## GPU Tiers (Legacy - VAST.ai)

- **Trial**: RTX 3060/3070, aggressive idle sleep
- **Core**: RTX 3090/4080, smart sleep (30min idle)
- **Pro**: RTX 4090/A100/H100, always-on option

---

## Next Steps

### Backend Compute / Computer Sourcing
- [ ] **Railway conversion + configuration**
  - [ ] Set up Railway project and environment
  - [ ] Configure deployment pipeline (push to deploy)
  - [ ] Set up environment variables (OPENAI_API_KEY, AGENT_ID, etc.)
  - [ ] Test container deployment and health checks
  - [ ] Configure networking (public URL for QR streaming)

### Testing & Verification
- [ ] **OpenClaw setup script verification**
  - [ ] Test that `infra/railway/bootstrap.sh` runs correctly
  - [ ] Verify OpenClaw starts and responds to `/health`
  - [ ] Test `openclaw channels login` command execution
  - [ ] Verify QR code generation and streaming works
- [ ] **Web app ↔ Instance communication**
  - [ ] Test backend can provision Railway instances
  - [ ] Test backend can communicate with running instances
  - [ ] Test QR code streaming from instance to web UI
  - [ ] Test WhatsApp linking flow end-to-end

### Docker Investigation
- [ ] Verify Railway Dockerfile builds correctly locally
- [ ] Test container runs with expected behavior
- [ ] Validate environment variable substitution in config

### Integrations & Agent Capabilities (Future)
- [ ] **Email integration**
  - [ ] Gmail OAuth setup and authentication flow
  - [ ] Email reading/sending via OpenClaw skills
- [ ] **Calendar integration**
  - [ ] Google Calendar OAuth
  - [ ] Event creation, reading, management
- [ ] **Task management**
  - [ ] Todoist/Notion integration options
  - [ ] Native task tracking in agent memory
- [ ] **General workflow integrations**
  - [ ] Define integration framework in OpenClaw
  - [ ] Document how to add new skills/tools

### Remaining Infrastructure
- [ ] **Database setup**
  - [ ] Supabase tables for users, agents, subscriptions
  - [ ] RLS policies for security
- [ ] **Authentication**
  - [ ] User auth flow (magic link or OAuth)
  - [ ] Session management
- [ ] **Billing**
  - [ ] Stripe integration (see `backend/src/services/stripe/`)
  - [ ] Subscription tiers and metering
- [ ] **Monitoring**
  - [ ] Instance health monitoring
  - [ ] Alerting for down instances
  - [ ] Usage tracking

---

## Claude Code Instructions

### Teaching Mode

When I ask questions or when you make significant code changes, explain the "why" not just the "what":
- What problem does this solve?
- What alternatives did we reject and why?
- What are the tradeoffs?
- What patterns or principles is this using?
- How does this connect to the broader architecture?

Keep a learning mindset. If I'm making a mistake, don't just fix it—explain what was wrong and how to think about it correctly next time.

### Debugging Approach

When I report a bug, **do NOT immediately try to fix it**. Follow this process:

1. **Reproduce first**: Ask clarifying questions if needed. Understand the exact steps to trigger the bug.
2. **Write a failing test**: Create a test that demonstrates the bug. The test should fail with the current code.
3. **Then fix**: Make the minimal change to make the test pass.
4. **Verify**: Run the test suite to ensure no regressions.

```bash
# Bug fix workflow
npm run test -- path/to/new-failing-test.ts  # Should fail
# Make fix
npm run test -- path/to/new-failing-test.ts  # Should pass
npm run test                                   # All tests pass
```

This ensures:
- We understand the bug before fixing
- The fix actually works
- The bug can't silently return

### Security Checklist

Before completing any PR or significant change, verify:

**Input Validation**
- [ ] All user input validated with Zod schemas before use
- [ ] No raw SQL queries (use Supabase client with RLS)
- [ ] File paths sanitized against traversal (`../`)
- [ ] API keys and secrets never logged or exposed in errors

**Authentication & Authorization**
- [ ] Protected routes verify JWT/session
- [ ] Agent/resource access scoped to owner (always check userId)
- [ ] No privilege escalation (user can't access other users' data)

**Secrets Management**
- [ ] No hardcoded secrets or API keys
- [ ] Secrets only in environment variables
- [ ] `.env` files in `.gitignore`
- [ ] Different secrets per environment

**API Security**
- [ ] CORS restricted to known origins in production
- [ ] No sensitive data in error messages (use generic errors)
- [ ] Rate limiting on public-facing endpoints

**Container Security**
- [ ] Docker images from trusted bases only
- [ ] Minimal packages installed
- [ ] No credentials baked into images

**Common Vulnerabilities to Check**
- [ ] SQL injection (use parameterized queries)
- [ ] XSS (sanitize user content before rendering)
- [ ] CSRF (verify origin on state-changing requests)
- [ ] Command injection (never interpolate user input into shell commands)
- [ ] Path traversal (validate file paths against allowed directories)

### Documentation Updates

When making significant changes, update relevant docs:
- `CLAUDE.md` - If commands, architecture, or conventions change
- `FORAQEEL.md` - If there are new lessons, bugs fixed, or patterns discovered
- Code comments - Only for non-obvious "why", not "what"

### Learning Journal

After fixing notable bugs or implementing complex features, add a brief entry to `FORAQEEL.md`:
- What was the problem?
- What was the root cause?
- How did we fix it?
- What's the lesson for the future?

This builds institutional knowledge over time.
