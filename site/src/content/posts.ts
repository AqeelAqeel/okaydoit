export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  author: string;
  readingTime: string;
  tags: string[];
}

export const posts: BlogPost[] = [
  {
    slug: 'clawdbot-ai',
    title: 'ClawdBot AI',
    description: 'ClawdBot AI is the intelligent assistant that handles your daily tasks through simple text messages. Learn how ClawdBot AI works and what it can do for you.',
    date: '2024-01-20',
    author: 'OkayDoIt Team',
    readingTime: '5 min read',
    tags: ['clawdbot', 'ai', 'assistant'],
  },
  {
    slug: 'what-is-clawdbot',
    title: 'What is ClawdBot?',
    description: 'What is ClawdBot? Discover the AI assistant that lets you manage email, calendar, and tasks just by texting. No apps, no commands - just conversation.',
    date: '2024-01-18',
    author: 'OkayDoIt Team',
    readingTime: '4 min read',
    tags: ['clawdbot', 'getting-started'],
  },
  {
    slug: 'what-is-moltbot',
    title: 'What is MoltBot?',
    description: 'What is MoltBot? Learn about MoltBot and how it relates to ClawdBot AI. Understand the technology behind conversational AI assistants.',
    date: '2024-01-16',
    author: 'OkayDoIt Team',
    readingTime: '4 min read',
    tags: ['moltbot', 'ai', 'technology'],
  },
  {
    slug: 'moltbot',
    title: 'MoltBot',
    description: 'MoltBot explained - the conversational AI technology powering modern text-based assistants. See how MoltBot compares to ClawdBot AI.',
    date: '2024-01-15',
    author: 'OkayDoIt Team',
    readingTime: '5 min read',
    tags: ['moltbot', 'technology'],
  },
];

export function getPostBySlug(slug: string): BlogPost | undefined {
  return posts.find((post) => post.slug === slug);
}

export function getAllPosts(): BlogPost[] {
  return posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
