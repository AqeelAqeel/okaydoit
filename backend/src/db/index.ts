/**
 * Database client using Supabase
 */

import { createClient } from '@supabase/supabase-js';
import { config } from '../config/index.js';

// Supabase client for auth and database
export const supabase = createClient(
  config.supabase.url,
  config.supabase.serviceKey // Use service key for backend operations
);

// Types
export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  tier: 'trial' | 'core' | 'pro';
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
}

export interface Agent {
  id: string;
  user_id: string;
  status: 'provisioning' | 'starting' | 'active' | 'paused' | 'error' | 'terminated';
  brain: string;
  has_own_key: boolean;
  provider_service_id: string | null;
  gateway_url: string | null;
  whatsapp_connected: boolean;
  whatsapp_phone: string | null;
  telegram_connected: boolean;
  telegram_chat_id: string | null;
  last_error: string | null;
  created_at: string;
  last_active_at: string | null;
}

// Database operations
export const db = {
  // Subscriptions
  subscriptions: {
    async findByUserId(userId: string): Promise<Subscription | null> {
      const { data } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single();
      return data;
    },

    async create(data: { userId: string; tier?: string }): Promise<Subscription> {
      const { data: subscription, error } = await supabase
        .from('subscriptions')
        .insert({ user_id: data.userId, tier: data.tier || 'trial', status: 'trialing' })
        .select()
        .single();
      if (error) throw error;
      return subscription;
    },

    async update(id: string, updates: Partial<Subscription>): Promise<Subscription> {
      const { data, error } = await supabase
        .from('subscriptions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
  },

  // Agents
  agents: {
    async findByUserId(userId: string): Promise<Agent | null> {
      const { data } = await supabase
        .from('agents')
        .select('*')
        .eq('user_id', userId)
        .neq('status', 'terminated')
        .single();
      return data;
    },

    async findById(id: string): Promise<Agent | null> {
      const { data } = await supabase
        .from('agents')
        .select('*')
        .eq('id', id)
        .single();
      return data;
    },

    async create(data: { userId: string; brain?: string; hasOwnKey?: boolean }): Promise<Agent> {
      const { data: agent, error } = await supabase
        .from('agents')
        .insert({
          user_id: data.userId,
          brain: data.brain || 'gpt4',
          has_own_key: data.hasOwnKey || false,
          status: 'provisioning',
        })
        .select()
        .single();
      if (error) throw error;
      return agent;
    },

    async findByPhone(phone: string): Promise<Agent | null> {
      const { data } = await supabase
        .from('agents')
        .select('*')
        .eq('whatsapp_phone', phone)
        .neq('status', 'terminated')
        .single();
      return data;
    },

    async update(id: string, updates: Partial<Agent>): Promise<Agent> {
      const { data, error } = await supabase
        .from('agents')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },

    async updateLastActive(id: string): Promise<void> {
      await supabase
        .from('agents')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', id);
    },
  },

  // Usage tracking
  usage: {
    async increment(agentId: string, field: 'messages_in' | 'messages_out' | 'model_tokens', amount = 1) {
      const today = new Date().toISOString().split('T')[0];

      // Upsert usage record
      const { data: existing } = await supabase
        .from('usage')
        .select('*')
        .eq('agent_id', agentId)
        .eq('date', today)
        .single();

      if (existing) {
        const currentValue = (existing as Record<string, number>)[field] || 0;
        await supabase
          .from('usage')
          .update({ [field]: currentValue + amount })
          .eq('id', (existing as { id: string }).id);
      } else {
        await supabase
          .from('usage')
          .insert({ agent_id: agentId, date: today, [field]: amount });
      }
    },
  },
};
