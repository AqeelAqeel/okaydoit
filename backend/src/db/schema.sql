-- ===========================================
-- OkayDoIt Database Schema for Supabase
-- ===========================================
-- Run this in: Supabase Dashboard → SQL Editor

-- Subscriptions table
create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  tier text not null default 'trial',
  status text not null default 'trialing',
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id)
);

-- Agents table
create table if not exists agents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  status text not null default 'provisioning',
  brain text not null default 'gpt4',
  has_own_key boolean default false,
  provider_service_id text,
  gateway_url text,
  whatsapp_connected boolean default false,
  whatsapp_phone text,
  telegram_connected boolean default false,
  telegram_chat_id text,
  last_error text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  last_active_at timestamptz
);

-- Usage tracking
create table if not exists usage (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references agents(id) on delete cascade not null,
  date date not null,
  messages_in integer default 0,
  messages_out integer default 0,
  model_tokens integer default 0,
  created_at timestamptz default now(),
  unique(agent_id, date)
);

-- Indexes
create index if not exists idx_agents_user_id on agents(user_id);
create index if not exists idx_agents_status on agents(status);
create index if not exists idx_agents_whatsapp_phone on agents(whatsapp_phone) where whatsapp_phone is not null;
create index if not exists idx_subscriptions_user_id on subscriptions(user_id);
create index if not exists idx_usage_agent_date on usage(agent_id, date);

-- Row Level Security (RLS)
alter table subscriptions enable row level security;
alter table agents enable row level security;
alter table usage enable row level security;

-- Policies: Users can only access their own data
create policy "Users can view own subscription"
  on subscriptions for select
  using (auth.uid() = user_id);

create policy "Users can view own agent"
  on agents for select
  using (auth.uid() = user_id);

create policy "Users can view own usage"
  on usage for select
  using (agent_id in (select id from agents where user_id = auth.uid()));

-- Service role can do everything (for backend)
create policy "Service role full access subscriptions"
  on subscriptions for all
  using (auth.role() = 'service_role');

create policy "Service role full access agents"
  on agents for all
  using (auth.role() = 'service_role');

create policy "Service role full access usage"
  on usage for all
  using (auth.role() = 'service_role');

-- Updated at trigger
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger subscriptions_updated_at
  before update on subscriptions
  for each row execute function update_updated_at();

create trigger agents_updated_at
  before update on agents
  for each row execute function update_updated_at();
