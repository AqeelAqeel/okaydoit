# OkayDoIt Implementation Plan

## Architecture Overview

**Key Insight**: OpenClaw handles channels natively. We don't build our own WhatsApp/Telegram integration - we leverage OpenClaw's built-in gateway.

```
User's Phone (WhatsApp)
        ↓ QR scan (Linked Devices)
        ↓
[VAST GPU Instance]
├── OpenClaw Gateway (:18789)
│   ├── WhatsApp channel (Baileys)
│   ├── Telegram channel (grammY)
│   └── Control UI (browser dashboard)
├── AI Model (GLM-4 / Kimi)
└── Skills (email, calendar, tasks)
        ↑
        │ WebSocket tunnel / status
        ↓
[OkayDoIt Backend]
├── Instance provisioning (VAST API)
├── QR code streaming to web
├── Usage metering / billing
└── User management
        ↑
        ↓
[Web App]
├── Onboarding (show QR, configure)
├── Dashboard (status, usage, cost)
└── Quick actions / templates
```

## Phase 1: Core Infrastructure (Current Focus)

### 1.1 OpenClaw Instance Setup

**What happens when we provision:**
1. VAST creates GPU instance with our golden image
2. Bootstrap script runs:
   - Installs OpenClaw: `npm install -g openclaw@latest`
   - Runs onboarding: `openclaw onboard --non-interactive`
   - Configures model provider (GLM/Kimi API key)
   - Starts gateway: `openclaw gateway --port 18789 --bind 0.0.0.0`
3. Gateway exposes:
   - Control UI at `:18789/`
   - WebSocket at `:18789/ws`
   - Health at `:18789/health`

### 1.2 WhatsApp QR Flow

**User experience:**
1. User clicks "Connect WhatsApp" in web app
2. Web app calls backend: `POST /api/agents/:id/channels/whatsapp/login`
3. Backend SSHes/calls into VAST instance
4. Runs: `openclaw channels login` (starts QR generation)
5. Streams QR code back to web app (WebSocket or polling)
6. User scans QR on phone
7. OpenClaw stores session in `~/.openclaw/credentials/whatsapp/`
8. Backend confirms connection, updates status

**Key files on instance:**
```
~/.openclaw/
├── openclaw.json          # Main config
├── credentials/
│   └── whatsapp/
│       └── creds.json     # WhatsApp session (persists)
├── skills/                # Installed skills
└── workspace/             # Agent memory/state
```

### 1.3 Instance Configuration

**openclaw.json for consumer use:**
```json
{
  "model": {
    "provider": "openai-compatible",
    "baseUrl": "https://api.glm.ai/v1",
    "apiKey": "${GLM_API_KEY}",
    "model": "glm-4"
  },
  "channels": {
    "whatsapp": {
      "enabled": true,
      "dmPolicy": "allowlist",
      "allowFrom": ["${USER_PHONE}"],
      "sendReadReceipts": true,
      "textChunkLimit": 4000
    }
  },
  "gateway": {
    "port": 18789,
    "bind": "0.0.0.0"
  },
  "agent": {
    "systemPrompt": "/root/.openclaw/prompts/consumer.md",
    "memory": {
      "enabled": true,
      "path": "/root/.openclaw/workspace/MEMORY.md"
    }
  }
}
```

## Phase 2: User Onboarding Flow

### 2.1 Streamlined Setup

1. **Sign up** → Create account (email/password or OAuth)
2. **Select tier** → Trial ($0 for 7 days), Core ($199/mo), Pro ($399/mo)
3. **Add payment** → Stripe checkout
4. **Provision agent** → Backend creates VAST instance
5. **Connect WhatsApp** → Show QR, user scans
6. **Done** → User can text their agent immediately

### 2.2 Web App Pages

```
/                    Landing page
/signup              Account creation
/onboarding          Step-by-step setup wizard
  /onboarding/tier   Select plan
  /onboarding/setup  Provision + connect channels
/dashboard           Main interface
  /dashboard/chat    Chat with agent (web fallback)
  /dashboard/memory  View/edit agent memory
  /dashboard/usage   Cost tracking
  /dashboard/settings Integration management
```

## Phase 3: Economics & Pricing

### 3.1 Cost Structure

**Our costs per user/month:**
- VAST GPU (RTX 3090): ~$0.30/hr × 720hr = $216 (always-on)
- VAST GPU (RTX 3090): ~$0.30/hr × 200hr = $60 (with smart sleep)
- Model API (GLM-4): ~$0.002/1K tokens × 500K = $1
- Platform overhead: ~$10

**Smart sleep logic:**
- Idle for 30 min → pause instance
- Incoming message → resume (takes ~30s)
- Reduces GPU cost by 70%+ for most users

### 3.2 Pricing Tiers

| Tier | Price | GPU | Idle Behavior | Margin |
|------|-------|-----|---------------|--------|
| Trial | $0 (7 days) | RTX 3060 | Aggressive sleep | Loss leader |
| Core | $199/mo | RTX 3090 | Smart sleep | ~$130 margin |
| Pro | $399/mo | RTX 4090 | Always-on option | ~$180 margin |
| Enterprise | Custom | A100/H100 | Dedicated | High margin |

### 3.3 Usage Caps & Metering

Track per user:
- GPU hours consumed
- Messages sent/received
- Model tokens used
- Skill invocations

Alerts:
- 80% of tier limit → warning
- 100% → throttle or pause
- Overage → charge per-use or upgrade prompt

## Phase 4: Out-of-Box Value

### 4.1 Pre-installed Skills

Every agent comes with:
- `smtp-send` - Send emails
- `google-calendar` - Read/write calendar (after OAuth)
- `web-search` - Brave Search integration
- `clawlist` - Task management
- `deepwork-tracker` - Focus sessions
- File operations (create, read, edit)

### 4.2 Quick Actions (Web UI)

Templates users can trigger from dashboard:
- "Schedule a meeting" → Opens guided flow
- "Draft an email" → Shows template + send
- "What's on my calendar?" → Fetches and displays
- "Summarize my day" → Agent generates summary
- "Set a reminder" → Creates task

### 4.3 Consumer Use Cases (Landing Page)

**Scheduling Assistant**
"Text: 'Set up a call with Sarah next Tuesday'"
Agent: Finds Sarah's email, checks calendars, sends invite

**Email Drafting**
"Text: 'Reply to John's email about the proposal'"
Agent: Reads thread, drafts professional response, sends when approved

**Daily Briefing**
"Text: 'What's my day look like?'"
Agent: Calendar summary, pending tasks, important emails

**Task Management**
"Text: 'Remind me to call mom at 5pm'"
Agent: Creates task, sends reminder via WhatsApp at 5pm

## Phase 5: Implementation Tasks

### Backend Updates Needed

1. **Instance management**
   - [ ] Update `vast-service.ts` to use correct VAST API
   - [ ] Add SSH/exec capability to run commands on instance
   - [ ] Implement health polling with OpenClaw's `/health`

2. **QR code streaming**
   - [ ] New endpoint: `POST /api/agents/:id/channels/whatsapp/login`
   - [ ] WebSocket for streaming QR updates to web
   - [ ] Timeout handling (QR expires in ~20s)

3. **Channel status**
   - [ ] Poll OpenClaw's `channels status` command
   - [ ] Endpoint: `GET /api/agents/:id/channels`

4. **Usage metering**
   - [ ] Track GPU uptime per instance
   - [ ] Proxy or poll OpenClaw for message counts
   - [ ] Store in database for billing

### Web App Updates Needed

1. **QR code display**
   - [ ] Component to show QR and handle scanning flow
   - [ ] Real-time status updates via WebSocket

2. **Dashboard enhancements**
   - [ ] Channel connection status (green/red indicators)
   - [ ] Usage graphs (messages, GPU hours)
   - [ ] Quick action buttons

3. **Chat fallback**
   - [ ] Web-based chat UI for when WhatsApp isn't available
   - [ ] Connects to OpenClaw's Control UI or via API

### Infrastructure Updates

1. **Golden image update**
   - [ ] Use OpenClaw's official install script
   - [ ] Pre-install common skills
   - [ ] Configure for remote access

2. **Bootstrap script**
   - [ ] Accept env vars for user config
   - [ ] Generate `openclaw.json` dynamically
   - [ ] Start gateway with correct bindings

## Next Actions

1. **Update bootstrap script** to properly install/configure OpenClaw
2. **Add QR streaming endpoint** to backend
3. **Build QR component** in web app
4. **Test end-to-end** on local machine first
5. **Test on VAST** with real GPU instance

---

## Sources

- [OpenClaw Documentation](https://docs.openclaw.ai/)
- [WhatsApp Channel Setup](https://docs.openclaw.ai/channels/whatsapp)
- [awesome-openclaw-skills](https://github.com/VoltAgent/awesome-openclaw-skills)
- [OpenClaw GitHub](https://github.com/openclaw/openclaw)
