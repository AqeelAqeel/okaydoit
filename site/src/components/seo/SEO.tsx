import { useEffect } from 'react';

interface SEOProps {
  title: string;
  description: string;
  canonical?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  publishedTime?: string;
  author?: string;
}

export default function SEO({
  title,
  description,
  canonical,
  ogImage = '/og-image.png',
  ogType = 'website',
  publishedTime,
  author,
}: SEOProps) {
  const fullTitle = title.includes('OkayDoIt') ? title : `${title} | OkayDoIt`;
  const siteUrl = 'https://okaydoit.com';

  useEffect(() => {
    // Set document title
    document.title = fullTitle;

    // Helper to set or update meta tags
    const setMeta = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? 'property' : 'name';
      let meta = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement | null;
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attribute, name);
        document.head.appendChild(meta);
      }
      meta.content = content;
    };

    // Helper to set or update link tags
    const setLink = (rel: string, href: string) => {
      let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = href;
    };

    // Basic meta tags
    setMeta('description', description);

    // Canonical URL
    if (canonical) {
      setLink('canonical', `${siteUrl}${canonical}`);
    }

    // Open Graph
    setMeta('og:title', fullTitle, true);
    setMeta('og:description', description, true);
    setMeta('og:type', ogType, true);
    setMeta('og:image', `${siteUrl}${ogImage}`, true);
    setMeta('og:site_name', 'OkayDoIt', true);
    if (canonical) {
      setMeta('og:url', `${siteUrl}${canonical}`, true);
    }

    // Article specific
    if (ogType === 'article' && publishedTime) {
      setMeta('article:published_time', publishedTime, true);
    }
    if (ogType === 'article' && author) {
      setMeta('article:author', author, true);
    }

    // Twitter
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', fullTitle);
    setMeta('twitter:description', description);
    setMeta('twitter:image', `${siteUrl}${ogImage}`);
  }, [fullTitle, description, canonical, ogImage, ogType, publishedTime, author]);

  return null;
}
