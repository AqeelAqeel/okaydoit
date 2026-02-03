# OkayDoIt Architecture

## The Real Setup

### What OpenClaw Actually Needs

OpenClaw is a **Node.js gateway** that:
1. Connects to messaging platforms (WhatsApp via Baileys, Telegram, etc.)
2. Calls AI model APIs (GLM-4, OpenAI, Claude - **remote API calls, not local**)
3. Manages agent state, memory, skills

**Hardware requirement: A Linux box with Node.js 22. That's it.**

No GPU needed unless you want to run local models (Llama, Mistral with ollama).

### Cost Comparison

| Setup | Monthly Cost | Use Case |
|-------|-------------|----------|
| VAST GPU (RTX 3090) | ~$200/mo | Local model inference |
| Cheap VPS (2GB RAM) | $5-20/mo | API-based models |
| Railway/Render | $5-25/mo | Managed deployment |

**For MVP with API models: Skip VAST, use cheap VPS.**

---

## Simplified Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        OkayDoIt Backend                         │
│                     (Railway / Render / VPS)                    │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │   Auth      │  │   Billing   │  │   Instance Manager      │ │
│  │  (Clerk)    │  │  (Stripe)   │  │   (spawn containers)    │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                     PostgreSQL                              ││
│  │   users, agents, subscriptions, usage                       ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ spawns per-user
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Per-User Agent Container                      │
│                   (Railway service / Fly machine)               │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                     OpenClaw Gateway                        ││
│  │   - WhatsApp connection (user scans QR)                     ││
│  │   - Calls GLM-4 / OpenAI API                                ││
│  │   - Persistent memory in volume                             ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ API calls
                              ▼
                    ┌─────────────────┐
                    │   Model APIs    │
                    │  GLM-4 / OpenAI │
                    └─────────────────┘
```

---

## Deployment Options

### Option A: Railway (Recommended for MVP)
- Backend as main service
- Spawn per-user services dynamically via Railway API
- PostgreSQL addon
- ~$20/mo base + $5-10/user

### Option B: Fly.io
- Backend on Fly
- Per-user Fly Machines (can hibernate when idle)
- Built-in PostgreSQL
- ~$10/mo base + $3-5/user (with hibernation)

### Option C: VAST.ai (Only if running local models)
- More complex
- Higher cost
- Only makes sense for local inference

---

## User Flow (Simplified)

1. User lands on okaydoit.com
2. Clicks "Get Started"
3. Signs in (Clerk / Auth0)
4. Adds payment (Stripe)
5. We spawn their agent container
6. Show WhatsApp QR code
7. They scan → connected
8. Start texting their agent

**No model selection. No configuration. Just QR → Go.**

---

## Database Schema

```sql
-- Users (from auth provider)
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  clerk_id TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Subscriptions
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  tier TEXT NOT NULL, -- 'trial', 'core', 'pro'
  stripe_subscription_id TEXT,
  status TEXT NOT NULL, -- 'active', 'canceled', 'past_due'
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agent instances
CREATE TABLE agents (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  status TEXT NOT NULL, -- 'provisioning', 'active', 'paused', 'terminated'

  -- Deployment info
  provider TEXT NOT NULL, -- 'railway', 'fly', 'vast'
  provider_instance_id TEXT,
  gateway_url TEXT,

  -- Channel status
  whatsapp_connected BOOLEAN DEFAULT FALSE,
  whatsapp_phone TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_active_at TIMESTAMPTZ
);

-- Usage tracking
CREATE TABLE usage (
  id UUID PRIMARY KEY,
  agent_id UUID REFERENCES agents(id),
  date DATE NOT NULL,
  messages_sent INTEGER DEFAULT 0,
  messages_received INTEGER DEFAULT 0,
  model_tokens_used INTEGER DEFAULT 0,
  compute_minutes INTEGER DEFAULT 0
);
```

---

## What We Actually Build

### Phase 1: Core (This Week)
1. **Backend API** on Railway
2. **PostgreSQL** for users/agents
3. **Clerk** for auth
4. **Container spawner** - creates OpenClaw containers per user
5. **QR streaming** - show WhatsApp QR in web UI
6. **Simple web app** - sign in → QR → done

### Phase 2: Billing
1. **Stripe** integration
2. **Usage tracking**
3. **Tier limits**

### Phase 3: Polish
1. **Dashboard** with quick actions
2. **Memory editor**
3. **Google OAuth** for calendar/email
