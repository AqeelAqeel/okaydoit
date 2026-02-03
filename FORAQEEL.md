# FOR AQEEL: The OkayDoIt Story

*A learning journal from building a managed AI agent platform*

---

## What Are We Actually Building Here?

Imagine you could hire a personal assistant that lives in the cloud, has access to your email, calendar, and messaging apps, and responds to you on WhatsApp. No app to install. No dashboard to check. You just text it like a friend, and it handles things.

That's OkayDoIt.

But here's the interesting part: we're not building an AI. We're building the *infrastructure* that lets AI assistants exist. Think of it like this—OpenAI builds the brain, WhatsApp provides the phone line, but someone needs to give the brain a body and plug it into the phone. That's us.

---

## The Architecture: A Restaurant Analogy

Picture a restaurant chain. You (the user) are a customer who wants a personal chef. Here's how the system maps:

| Restaurant | OkayDoIt |
|------------|----------|
| Corporate HQ | Our backend (Fastify server) |
| Kitchen space | GPU instance (VAST.ai/Railway) |
| The chef | OpenClaw (AI gateway) |
| Chef's brain | GLM-4/GPT-4/Claude |
| How you contact your chef | WhatsApp/Telegram |
| The menu/ordering system | Our web dashboard |

When you sign up:
1. Corporate HQ provisions a kitchen space for your chef
2. The chef is hired and given a brain (AI model)
3. You get the chef's phone number (via QR scan)
4. Now you just text the chef whenever you need something

The key insight: **we don't make chefs or kitchens**. We orchestrate everything so you get your own chef without any of the complexity.

---

## The Technical Stack: Why These Choices?

### Backend: Fastify (not Express)

Express is the default choice everyone reaches for. So why Fastify?

**Speed**: Fastify is 2x faster than Express in benchmarks. When you're proxying QR codes in real-time and managing WebSocket connections, that matters.

**TypeScript-first**: Fastify was built with TypeScript in mind. The plugin system is typed, the request/reply objects are typed, and you don't need `@types/express`.

**Schema validation built-in**: Fastify integrates with JSON Schema natively. We use Zod, but Fastify's validation layer means we're not reimplementing request validation.

```typescript
// This is cleaner than Express middleware chains
fastify.post('/api/agents', {
  schema: { body: CreateAgentSchema }
}, async (request, reply) => {
  // request.body is already validated and typed
})
```

**The lesson**: Don't default to the most popular choice. Ask "what does this project actually need?" Express is fine, but we needed speed and type safety.

### Frontend: React 19 + Vite (not Next.js)

Next.js is the obvious choice for React apps. But we chose Vite. Here's the thinking:

**Our app is a SPA that talks to a separate backend**. Next.js shines when you want server-side rendering, API routes, and full-stack integration. But we already have a backend. Next.js would have been a second server doing half-jobs.

**Vite is fast**. Like, *really* fast. Hot module replacement is instant. The dev server starts in milliseconds. When you're iterating on UI, this matters more than you think.

**Simplicity**: Vite + React Router is dead simple. No framework magic. No `getServerSideProps`. No pages directory conventions. Just React.

```
site/src/
├── pages/         # Just React components
├── components/    # Just React components
└── App.tsx        # Just a router
```

**The lesson**: Match complexity to requirements. Next.js is powerful but we'd have used 10% of it. Better tools aren't always bigger tools.

### Database: Supabase (not raw Postgres or Firebase)

Supabase gave us:
- PostgreSQL (real SQL, real transactions)
- Authentication (JWT-based, works with any frontend)
- Real-time subscriptions (we could add live agent status updates)
- Auto-generated TypeScript types from schema
- Row-level security (users can only see their own agents)

We could have spun up raw Postgres and built auth ourselves. We could have used Firebase (NoSQL). Supabase hit the sweet spot: real database, batteries included.

**The lesson**: Evaluate "build vs buy" on a per-feature basis. Auth is a solved problem. Don't solve it again.

### Container Orchestration: Railway (not Kubernetes)

We need to spawn containers dynamically. One per user. Each runs an AI agent.

Kubernetes could do this. But K8s is complex. You need to understand pods, deployments, services, ingress, persistent volumes...

Railway gives us:
- GraphQL API to spawn containers
- Automatic HTTPS domains
- Environment variable management
- Logs and monitoring
- Pay-per-use pricing

```typescript
// This spawns a container. That's it.
const mutation = `
  mutation ServiceCreate($input: ServiceCreateInput!) {
    serviceCreate(input: $input) { id }
  }
`
```

**The lesson**: Kubernetes is for when you have a dedicated platform team. Railway is for when you have a deadline.

---

## The Monorepo Structure: Organized Chaos

```
okaydoit/
├── backend/          # The brain
├── site/             # The face
├── infra/vast/       # The skeleton
└── package.json      # The spine
```

Why a monorepo with npm workspaces instead of separate repos?

1. **Shared types**: `Agent` interface used in backend and frontend? Define once.
2. **Atomic changes**: Change an API endpoint? Update frontend to match. One commit, one PR.
3. **Simpler CI/CD**: One repo to clone, one set of tests to run.

The alternative—multiple repos with published packages—adds friction. Every shared change becomes: bump version, publish, update consumers, test again. That's fine for libraries. Overkill for a small team.

---

## The Instance Lifecycle: Birth to Death of an Agent

This is the most interesting part of the architecture. Follow along:

### 1. Creation Request
```
Frontend: "Create agent for user-123 with GPT-4"
         ↓
Backend:  POST /api/agents
```

### 2. Database Record
```typescript
// backend/src/services/agent/agent-service.ts
const agent = await db.createAgent({
  userId,
  status: 'provisioning',
  brain: 'gpt4',
})
```

Status is `provisioning`. The agent exists in our database but has no physical instance yet.

### 3. Railway Container Spawn
```typescript
// backend/src/services/deployment/railway-service.ts
const service = await this.createAgentService(agent.id, userId)
```

This GraphQL call tells Railway: "Create a new container from our Docker image, inject these environment variables, give it a public URL."

Railway takes ~20 seconds to:
- Pull the Docker image
- Create a VM
- Boot the container
- Assign a domain

### 4. Bootstrap Sequence

Inside the container, `setup.sh` runs:
```bash
# Create workspace
mkdir -p /workspace

# Write identity
echo "Agent: $AGENT_ID for User: $AGENT_USER_ID" > /workspace/IDENTITY.md

# Start OpenClaw gateway
openclaw serve --config /config/openclaw.json
```

OpenClaw is now listening on port 8080.

### 5. Health Check Loop

```typescript
// backend/src/services/agent/agent-service.ts
while (attempts < maxAttempts) {
  const healthy = await this.checkHealth(gatewayUrl)
  if (healthy) {
    await db.updateAgent(agentId, { status: 'active' })
    return
  }
  await sleep(3000)
}
```

We poll `/health` every 3 seconds until OpenClaw responds. Then we flip status to `active`.

### 6. WhatsApp Connection

Now the user sees a QR code. This part is clever:

```
Frontend          Backend            Railway Instance       WhatsApp
   |                  |                    |                    |
   |---SSE connect--->|                    |                    |
   |                  |---HTTP GET-------->|                    |
   |                  |                    |---Request QR------>|
   |                  |                    |<---QR image--------|
   |                  |<--Stream QR--------|                    |
   |<----SSE event----|                    |                    |
   |                  |                    |                    |
   [User scans QR with phone]             |                    |
   |                  |                    |<---Validated-------|
   |                  |<--Status update----|                    |
   |<---Connected-----|                    |                    |
```

We're using Server-Sent Events (SSE) because:
- Simpler than WebSockets for one-way streams
- Works through proxies and CDNs
- Automatic reconnection

**The lesson**: The agent's lifecycle is a state machine. `provisioning` → `starting` → `active` → `paused` → `terminated`. Every transition has a trigger. Make states explicit.

---

## The Hard Parts: Bugs We Hit and How We Fixed Them

### Bug #1: QR Code Timing Race

**The symptom**: Users would see a QR code, scan it, but nothing would happen. Then the QR would refresh and scanning the new one worked.

**Root cause**: WhatsApp QR codes expire after ~20 seconds. If the user took 15 seconds to scan, and our frontend refreshed at 10 seconds, the displayed QR was already expired.

**The fix**:
1. Include expiration time in QR events
2. Show countdown timer to user
3. Only refresh when expired, not on arbitrary interval

```typescript
// Now we send this
{ type: 'qr', data: base64, expiresAt: Date.now() + 20000 }
```

**The lesson**: Real-time UX requires thinking about time. What expires? What refreshes? What can the user miss?

### Bug #2: Railway Domain DNS Propagation

**The symptom**: Container would be running, health endpoint would work from Railway's dashboard, but our backend's health check would fail.

**Root cause**: DNS. Railway creates a subdomain like `agent-xyz.up.railway.app`. DNS propagation takes seconds to minutes. We were checking health before DNS resolved.

**The fix**:
1. Query Railway API for the internal IP, not the domain
2. Add exponential backoff to health checks
3. Check Railway deployment status before health checking

```typescript
// Before: Immediately check health after domain creation
// After: Wait for deployment status = ACTIVE, then check health
```

**The lesson**: Distributed systems have timing issues. DNS, container startup, database replication—assume nothing is instant.

### Bug #3: WebSocket State Management

**The symptom**: Users would disconnect and reconnect to the dashboard. Their agent would still show "connecting" even though WhatsApp was already linked.

**Root cause**: We were tracking WhatsApp status client-side only. Refresh = state loss.

**The fix**:
1. Persist WhatsApp connection status in database
2. Fetch current status on page load
3. Use SSE for real-time updates, not initial state

```typescript
// On dashboard mount:
const agent = await api.getAgent(agentId)  // Includes whatsapp_connected
// Then subscribe to changes:
api.subscribeToWhatsAppQR(agentId, onEvent)
```

**The lesson**: Client state is ephemeral. Anything important goes in the database.

### Bug #4: The Cold Start Problem

**The symptom**: First message after hours of inactivity would timeout or fail.

**Root cause**: Railway puts idle containers to sleep. Cold start takes 10+ seconds. WhatsApp expects replies within 5 seconds.

**The fix**: Two approaches:
1. **Keep-alive**: Ping the container every 10 minutes
2. **Warm-up**: When user opens dashboard, wake the agent

```typescript
// Dashboard component
useEffect(() => {
  api.sendMessage(agentId, { type: 'ping' })  // Wake it up
}, [])
```

**The lesson**: Serverless/containerized apps have cold starts. Design for it or pay for always-on.

---

## Security: The Checklist We Follow

Every PR gets this checklist:

### Input Validation
- [ ] All user input validated with Zod schemas
- [ ] No raw SQL queries (use Supabase client with RLS)
- [ ] File paths sanitized (no `../` traversal)
- [ ] API keys never logged

### Authentication
- [ ] Protected routes check JWT
- [ ] Agent access scoped to owner (userId check)
- [ ] API keys for external services in environment variables only

### Secrets
- [ ] No hardcoded secrets (check with `git secrets`)
- [ ] `.env` in `.gitignore`
- [ ] Different secrets per environment (dev/prod)

### API Security
- [ ] Rate limiting on public endpoints
- [ ] CORS restricted to known origins
- [ ] No sensitive data in error messages

### Container Security
- [ ] Docker image from trusted base (nvidia/cuda official)
- [ ] No root user in container (use node user)
- [ ] Minimal installed packages

---

## Patterns That Worked Well

### 1. Service Layer Separation

```
Routes (thin) → Services (thick) → Database (thin)
```

Routes validate and delegate. Services contain business logic. Database layer is just typed queries.

```typescript
// routes/agents.ts - thin
fastify.post('/api/agents', async (req, reply) => {
  const agent = await agentService.create(req.body.userId)
  return agent
})

// services/agent-service.ts - thick
async create(userId: string) {
  const agent = await db.createAgent({ userId, status: 'provisioning' })
  await this.provision(agent)
  return agent
}
```

### 2. Async Generators for Streaming

When OpenClaw streams QR events, we use async generators:

```typescript
async *initiateWhatsAppLogin(instanceId: string) {
  const eventSource = new EventSource(url)

  while (true) {
    const event = await waitForEvent(eventSource)
    yield event
    if (event.type === 'connected' || event.type === 'error') break
  }
}
```

This lets the route handler iterate naturally:

```typescript
for await (const event of instanceControl.initiateWhatsAppLogin(id)) {
  reply.raw.write(`data: ${JSON.stringify(event)}\n\n`)
}
```

### 3. Explicit State Machines

Agent status isn't a string. It's a state machine:

```
provisioning → starting → active ⇄ paused → terminated
                          ↓
                        error
```

Every status transition has a method:
- `provision()`: provisioning → starting → active
- `pause()`: active → paused
- `resume()`: paused → active
- `terminate()`: any → terminated

### 4. Environment-Based Configuration

```typescript
// config/index.ts
export const config = {
  port: process.env.PORT || 3001,
  supabase: {
    url: process.env.SUPABASE_URL!,  // Required (throws if missing)
    anonKey: process.env.SUPABASE_ANON_KEY!,
  },
  railway: {
    token: process.env.RAILWAY_API_TOKEN,  // Optional
  },
}
```

Single source of truth for all configuration. TypeScript catches missing required vars at startup.

---

## How Good Engineers Think

Some principles I've observed building this:

### 1. "Make it work, make it right, make it fast"

First version of QR streaming was polling every 500ms. Terrible. But it worked. Then we refactored to SSE. Then we optimized for mobile network conditions.

Ship working code. Refactor with context.

### 2. "The best code is no code"

We don't build WhatsApp integration. OpenClaw does it. We don't build auth. Supabase does it. We don't manage containers. Railway does it.

Our code is the *orchestration*. The glue. The less glue, the better.

### 3. "Name things as if you'll forget in 6 months"

```typescript
// Bad
const s = await getS(id)

// Good
const agent = await agentService.getStatus(agentId)
```

You will forget. Your teammates will forget. Name things for the confused future person reading the code.

### 4. "Errors are data, not exceptions"

```typescript
// Returning errors as values
type Result<T> = { ok: true, data: T } | { ok: false, error: string }

async function createAgent(userId: string): Promise<Result<Agent>> {
  if (!userId) return { ok: false, error: 'userId required' }
  // ...
}
```

Exceptions are for unexpected failures. Business rule violations are expected. Handle them explicitly.

### 5. "The database is the source of truth"

Not React state. Not Redux. Not a cache. The database.

If it matters, it's in Postgres. Everything else is derived.

---

## What I'd Do Differently Next Time

### 1. Start with E2E Tests

We built features, then added tests. Should have been: write test for "user can create agent and connect WhatsApp", then build until green.

Testing after the fact catches less. You've already designed around the code structure, not the user flow.

### 2. Invest in Observability Earlier

When something breaks in production, you need:
- Request tracing (which endpoint, which user)
- Error aggregation (Sentry)
- Metrics (container spawn time, WhatsApp connect rate)

We added this late. Should have been week 1.

### 3. Design the Error States First

Happy path is easy. What happens when:
- Railway times out?
- WhatsApp rejects the QR?
- User's GPU instance crashes?

We discovered these cases in production. Should have designed for them upfront.

### 4. Document API Contracts

We have TypeScript types. We should also have OpenAPI spec. Frontend and backend developers need a shared contract, not just shared code.

---

## Technologies to Learn From This Project

| Technology | What to Learn |
|------------|--------------|
| **Fastify** | Plugin architecture, schema validation, lifecycle hooks |
| **Supabase** | Row-level security, real-time subscriptions, edge functions |
| **Railway** | GraphQL API design, container lifecycle, infrastructure as code |
| **Vite** | ES modules, HMR, build optimization |
| **React 19** | Server components (future), concurrent rendering, Suspense |
| **TailwindCSS** | Utility-first CSS, design systems, responsive patterns |
| **Docker** | Multi-stage builds, layer caching, security hardening |
| **Server-Sent Events** | One-way streaming, reconnection handling, browser compatibility |

---

## Final Thoughts

Building OkayDoIt taught me that the hardest part isn't the code. It's the coordination.

How do you spawn a container in Virginia, wait for DNS to propagate, ping a health endpoint, stream a QR code through two proxies, and show it to a user in Tokyo—all within the 20 seconds before WhatsApp expires the QR?

That's distributed systems. That's what makes this interesting.

The code is just how we express the coordination.

---

---

## Session Log: February 3, 2026

### TypeScript Fixes Session

**Problem**: Backend had ~30 TypeScript compilation errors preventing build.

**Root Causes**:
1. **snake_case vs camelCase mismatch** - Database returns `last_error`, code was using `lastError`
2. **Missing config properties** - Services expected `config.vast`, `config.integrations` that weren't defined
3. **Missing methods** - `AgentService` was missing `getAgentByUserPhone()` and `sendMessage()`
4. **Type assertions** - GraphQL responses needed explicit typing

**Fixes Applied**:
1. Updated `config/index.ts` to add `vast`, `integrations`, `logLevel`, and flat `modelApiKey/modelBaseUrl/modelName` properties
2. Fixed all database field access to use snake_case (`provider_service_id`, `gateway_url`, etc.)
3. Added `getAgentByUserPhone()` and `sendMessage()` methods to AgentService
4. Added `findByPhone()` method to database layer
5. Added type assertions to GraphQL responses in railway-service
6. Updated Agent type to include `telegram_connected` and `telegram_chat_id`

**Lesson**: When using an ORM or database client that returns snake_case (like Supabase), either:
1. Use a transformer to convert to camelCase, OR
2. Be consistent with snake_case throughout the codebase

Mixing conventions creates maintenance nightmares.

---

*Last updated: February 2026*
*Built by Aqeel with help from Claude*
