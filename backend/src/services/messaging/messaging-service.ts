import { AgentService } from '../agent/agent-service.js';
import { config } from '../../config/index.js';

export class MessagingService {
  private agentService = new AgentService();

  /**
   * Handle incoming WhatsApp message.
   * Flow: Message comes in -> find user's agent -> forward message -> get response -> send back
   */
  async handleWhatsAppMessage(payload: WhatsAppPayload): Promise<void> {
    const entry = payload.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;

    if (!value?.messages?.length) {
      // Not a message event (could be status update)
      return;
    }

    for (const message of value.messages) {
      if (message.type !== 'text' || !message.text?.body) {
        continue;
      }

      const fromPhone = message.from;
      const messageText = message.text.body;

      console.log(`[WhatsApp] Message from ${fromPhone}: ${messageText}`);

      try {
        // Find the agent for this user
        const agent = await this.agentService.getAgentByUserPhone(fromPhone);

        if (!agent) {
          await this.sendWhatsAppMessage(
            fromPhone,
            "I don't recognize this number. Please set up your agent at okaydoit.com first."
          );
          continue;
        }

        // Forward to agent and get response
        const response = await this.agentService.sendMessage(agent.id, messageText, fromPhone);

        // Send response back to user
        await this.sendWhatsAppMessage(fromPhone, response);

      } catch (err) {
        console.error(`[WhatsApp] Error handling message:`, err);
        await this.sendWhatsAppMessage(
          fromPhone,
          "Sorry, something went wrong. Please try again."
        );
      }
    }
  }

  /**
   * Send a WhatsApp message to a user
   */
  async sendWhatsAppMessage(to: string, text: string): Promise<void> {
    const { phoneNumberId, accessToken } = config.integrations.whatsapp;

    if (!phoneNumberId || !accessToken) {
      console.warn('[WhatsApp] Not configured, skipping send');
      return;
    }

    const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { body: text },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`WhatsApp API error: ${error}`);
    }

    console.log(`[WhatsApp] Sent message to ${to}`);
  }

  /**
   * Handle incoming Telegram message
   */
  async handleTelegramMessage(payload: TelegramPayload): Promise<void> {
    const message = payload.message;
    if (!message?.text) return;

    const chatId = message.chat.id;
    const text = message.text;
    const userId = message.from?.id?.toString();

    console.log(`[Telegram] Message from ${userId}: ${text}`);

    try {
      // Find agent for this user
      const agent = await this.agentService.getAgentByUserPhone(userId || '');

      if (!agent) {
        await this.sendTelegramMessage(chatId, "Please connect your Telegram at okaydoit.com first.");
        return;
      }

      const response = await this.agentService.sendMessage(agent.id, text, userId || '');
      await this.sendTelegramMessage(chatId, response);

    } catch (err) {
      console.error(`[Telegram] Error:`, err);
      await this.sendTelegramMessage(chatId, "Sorry, something went wrong.");
    }
  }

  async sendTelegramMessage(chatId: number, text: string): Promise<void> {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      console.warn('[Telegram] Not configured');
      return;
    }

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  }
}

interface WhatsAppPayload {
  object: string;
  entry?: Array<{
    id: string;
    changes?: Array<{
      value?: {
        messaging_product: string;
        metadata: { phone_number_id: string };
        messages?: Array<{
          from: string;
          id: string;
          timestamp: string;
          type: string;
          text?: { body: string };
        }>;
      };
    }>;
  }>;
}

interface TelegramPayload {
  update_id: number;
  message?: {
    message_id: number;
    from?: { id: number; first_name: string };
    chat: { id: number; type: string };
    text?: string;
  };
}
