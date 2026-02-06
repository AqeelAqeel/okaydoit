import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { routesMeta, type RouteMeta } from '../src/seo/meta.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const SITE_URL = 'https://okaydoit.com';

function buildMetaTags(route: RouteMeta): string {
  const fullUrl = `${SITE_URL}${route.canonical}`;
  const imageUrl = `${SITE_URL}${route.ogImage}`;

  const tags: string[] = [
    `<meta name="description" content="${escapeAttr(route.description)}">`,
    `<link rel="canonical" href="${fullUrl}">`,
    `<meta name="robots" content="index, follow">`,
    // Open Graph
    `<meta property="og:title" content="${escapeAttr(route.title)}">`,
    `<meta property="og:description" content="${escapeAttr(route.description)}">`,
    `<meta property="og:type" content="${route.ogType}">`,
    `<meta property="og:url" content="${fullUrl}">`,
    `<meta property="og:image" content="${imageUrl}">`,
    `<meta property="og:site_name" content="OkayDoIt">`,
    // Twitter
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(route.title)}">`,
    `<meta name="twitter:description" content="${escapeAttr(route.description)}">`,
    `<meta name="twitter:image" content="${imageUrl}">`,
  ];

  // Article-specific tags
  if (route.ogType === 'article') {
    if (route.publishedTime) {
      tags.push(
        `<meta property="article:published_time" content="${route.publishedTime}">`
      );
    }
    if (route.author) {
      tags.push(
        `<meta property="article:author" content="${escapeAttr(route.author)}">`
      );
    }
  }

  return tags.join('\n    ');
}

function buildJsonLd(route: RouteMeta): string {
  const schemas = Array.isArray(route.jsonLd) ? route.jsonLd : [route.jsonLd];
  return schemas
    .map(
      (schema) =>
        `<script type="application/ld+json">${JSON.stringify(schema)}</script>`
    )
    .join('\n    ');
}

function buildNoscript(route: RouteMeta): string {
  return `<noscript><h1>${escapeHtml(route.title)}</h1><p>${escapeHtml(route.description)}</p><p>Please enable JavaScript to use OkayDoIt.</p></noscript>`;
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generateSitemap(): string {
  const today = new Date().toISOString().split('T')[0];
  const urls = routesMeta.map(
    (route) => `  <url>
    <loc>${SITE_URL}${route.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.path === '/blog' ? 'daily' : route.ogType === 'article' ? 'monthly' : 'weekly'}</changefreq>
    <priority>${route.path === '/' ? '1.0' : route.ogType === 'article' ? '0.9' : '0.8'}</priority>
  </url>`
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}

function injectRoute(template: string, route: RouteMeta): string {
  let html = template;

  // Remove existing baseline meta tags to avoid duplicates
  html = html.replace(/\s*<meta name="description"[^>]*>/g, '');
  html = html.replace(/\s*<meta name="robots"[^>]*>/g, '');

  // Replace title
  html = html.replace(
    /<title>.*?<\/title>/,
    `<title>${escapeHtml(route.title)}</title>`
  );

  // Inject meta tags and JSON-LD before </head>
  const metaTags = buildMetaTags(route);
  const jsonLd = buildJsonLd(route);
  html = html.replace(
    '</head>',
    `    ${metaTags}\n    ${jsonLd}\n  </head>`
  );

  // Inject noscript content inside <div id="root">
  const noscript = buildNoscript(route);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${noscript}</div>`
  );

  return html;
}

function routeToFilePath(routePath: string): string {
  if (routePath === '/') return path.join(distDir, 'index.html');
  return path.join(distDir, routePath, 'index.html');
}

// Main
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

console.log('Injecting SEO into built HTML...\n');

for (const route of routesMeta) {
  const html = injectRoute(template, route);
  const filePath = routeToFilePath(route.path);
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, html);
  console.log(`  ${route.path} -> ${path.relative(distDir, filePath)}`);
}

// Generate sitemap
const sitemap = generateSitemap();
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap);
console.log('\n  sitemap.xml generated with current dates');

console.log('\nDone! SEO injection complete.');
