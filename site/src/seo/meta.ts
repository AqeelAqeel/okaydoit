import { posts } from '../content/posts';

const SITE_URL = 'https://okaydoit.com';
const OG_IMAGE = '/og-image.png';

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  canonical: string;
  ogType: 'website' | 'article';
  ogImage: string;
  publishedTime?: string;
  author?: string;
  jsonLd: object | object[];
}

function buildBreadcrumbs(
  items: { name: string; path: string }[]
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

function blogPostMeta(slug: string): RouteMeta {
  const post = posts.find((p) => p.slug === slug)!;
  return {
    path: `/blog/${slug}`,
    title: `${post.title} | OkayDoIt`,
    description: post.description,
    canonical: `/blog/${slug}`,
    ogType: 'article',
    ogImage: OG_IMAGE,
    publishedTime: post.date,
    author: post.author,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        author: { '@type': 'Person', name: post.author },
        publisher: {
          '@type': 'Organization',
          name: 'OkayDoIt',
          url: SITE_URL,
        },
        mainEntityOfPage: `${SITE_URL}/blog/${slug}`,
        image: `${SITE_URL}${OG_IMAGE}`,
      },
      buildBreadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
        { name: post.title, path: `/blog/${slug}` },
      ]),
    ],
  };
}

export const routesMeta: RouteMeta[] = [
  {
    path: '/',
    title: 'OkayDoIt - Your AI That Actually Does Things',
    description:
      'Just text what you want. OkayDoIt handles your email, calendar, documents, and tasks automatically. No apps. No commands. Just conversation.',
    canonical: '/',
    ogType: 'website',
    ogImage: OG_IMAGE,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'OkayDoIt',
        url: SITE_URL,
        logo: `${SITE_URL}/favicon.svg`,
        description:
          'Managed AI agent platform. Your personal AI assistant that handles email, calendar, documents, and tasks through WhatsApp and Telegram.',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'OkayDoIt',
        url: SITE_URL,
      },
    ],
  },
  {
    path: '/blog',
    title: 'Blog | OkayDoIt',
    description:
      'Learn how to get more done with AI. Tips, tutorials, and updates from the OkayDoIt team.',
    canonical: '/blog',
    ogType: 'website',
    ogImage: OG_IMAGE,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'OkayDoIt Blog',
        description:
          'Learn how to get more done with AI. Tips, tutorials, and updates from the OkayDoIt team.',
        url: `${SITE_URL}/blog`,
        publisher: {
          '@type': 'Organization',
          name: 'OkayDoIt',
        },
      },
      buildBreadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
      ]),
    ],
  },
  ...posts.map((p) => blogPostMeta(p.slug)),
];

export function getRouteMeta(path: string): RouteMeta | undefined {
  return routesMeta.find((r) => r.path === path);
}
