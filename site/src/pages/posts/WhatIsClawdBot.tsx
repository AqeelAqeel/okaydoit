import BlogLayout from '../../components/blog/BlogLayout';
import { getPostBySlug } from '../../content/posts';

export default function WhatIsClawdBot() {
  const post = getPostBySlug('what-is-clawdbot')!;

  return (
    <BlogLayout post={post}>
      <p>
        <strong>What is ClawdBot?</strong> If you've been searching for a smarter way to manage your daily tasks, ClawdBot might be exactly what you need. It's an AI assistant that works through the messaging apps you already use—WhatsApp and Telegram.
      </p>

      <h2>ClawdBot Explained</h2>

      <p>
        ClawdBot is a personal AI assistant that you interact with through text messages. Instead of opening multiple apps to send emails, check your calendar, or create documents, you just text ClawdBot what you need. It handles everything else.
      </p>

      <p>
        Think of ClawdBot as having a capable assistant available 24/7, right in your pocket. No new apps to download, no complicated interfaces to learn. If you can send a text message, you can use ClawdBot.
      </p>

      <h2>What Can ClawdBot Do?</h2>

      <p>
        ClawdBot isn't just a chatbot that answers questions. It actually takes action:
      </p>

      <ul>
        <li><strong>Email management</strong> — "Send John the project update" or "Reply to Sarah's email saying I'll call tomorrow"</li>
        <li><strong>Calendar control</strong> — "Schedule a meeting with the team for Friday at 2pm" or "What's on my calendar today?"</li>
        <li><strong>Task tracking</strong> — "Remind me to call the dentist tomorrow" or "Add groceries to my shopping list"</li>
        <li><strong>Document creation</strong> — "Create a spreadsheet tracking this month's expenses"</li>
      </ul>

      <h2>How is ClawdBot Different?</h2>

      <p>
        There are plenty of AI assistants out there. What makes ClawdBot different?
      </p>

      <h3>It Lives in Your Messaging App</h3>
      <p>
        No new app to install or check. ClawdBot works through WhatsApp and Telegram—apps you probably already have open throughout the day.
      </p>

      <h3>It Actually Does Things</h3>
      <p>
        Most AI assistants just talk. ClawdBot connects to your email, calendar, and productivity tools to take real actions. When you say "send that email," it actually sends it.
      </p>

      <h3>It Understands Context</h3>
      <p>
        ClawdBot remembers your conversations and learns your preferences. "Schedule the usual Monday meeting" works because ClawdBot knows what that means for you.
      </p>

      <h2>Is ClawdBot Safe?</h2>

      <p>
        Security is built into ClawdBot from the ground up:
      </p>
      <ul>
        <li>Your ClawdBot runs on dedicated infrastructure, not shared with other users</li>
        <li>All conversations are encrypted end-to-end</li>
        <li>You control exactly what ClawdBot can access</li>
        <li>Your data is never used to train AI models</li>
      </ul>

      <h2>How to Get ClawdBot</h2>

      <p>
        Getting started with ClawdBot is simple:
      </p>
      <ol>
        <li>Visit OkayDoIt and sign up for a free 7-day trial</li>
        <li>Scan the QR code with your WhatsApp or Telegram</li>
        <li>Start texting your new AI assistant</li>
      </ol>

      <p>
        No credit card required for the trial. No complicated setup. In a few minutes, you'll have an AI assistant ready to help with whatever you need.
      </p>

      <h2>Who Uses ClawdBot?</h2>

      <p>
        ClawdBot is designed for anyone who wants to spend less time managing tools and more time on what matters. It's especially popular with:
      </p>
      <ul>
        <li>Busy professionals who live in their inbox</li>
        <li>People who prefer texting over navigating apps</li>
        <li>Anyone who wants a simpler way to stay organized</li>
      </ul>

      <p>
        If you've ever wished you could just <em>tell</em> your phone what to do instead of tapping through menus, ClawdBot is for you.
      </p>
    </BlogLayout>
  );
}
