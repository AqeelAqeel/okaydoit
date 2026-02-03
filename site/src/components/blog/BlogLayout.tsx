import { Link } from 'react-router-dom';
import type { BlogPost } from '../../content/posts';
import SEO from '../seo/SEO';

interface BlogLayoutProps {
  post: BlogPost;
  children: React.ReactNode;
}

export default function BlogLayout({ post, children }: BlogLayoutProps) {
  return (
    <>
      <SEO
        title={post.title}
        description={post.description}
        canonical={`/blog/${post.slug}`}
        ogType="article"
        publishedTime={post.date}
        author={post.author}
      />

      <article className="section">
        <div className="container-tight">
          {/* Breadcrumb */}
          <nav className="mb-8">
            <Link to="/blog" className="text-brand-600 hover:text-brand-700 text-sm font-medium flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              Back to Blog
            </Link>
          </nav>

          {/* Header */}
          <header className="max-w-3xl">
            <div className="flex gap-2 mb-4">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-sm font-medium bg-brand-50 text-brand-700 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>

            <h1 className="heading-1 text-gray-900">{post.title}</h1>

            <p className="mt-4 text-xl text-gray-600">{post.description}</p>

            <div className="mt-6 flex items-center gap-4 text-sm text-gray-500 border-b border-gray-100 pb-8">
              <span>{post.author}</span>
              <span>•</span>
              <span>{post.date}</span>
              <span>•</span>
              <span>{post.readingTime}</span>
            </div>
          </header>

          {/* Content */}
          <div className="mt-12 max-w-3xl">
            <div className="prose prose-lg prose-gray max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-brand-600 prose-a:no-underline hover:prose-a:underline prose-strong:text-gray-900 prose-img:rounded-xl">
              {children}
            </div>
          </div>

          {/* CTA */}
          <div className="mt-16 max-w-3xl bg-brand-50 rounded-2xl p-8 lg:p-10">
            <h2 className="text-2xl font-bold text-gray-900">Ready to try OkayDoIt?</h2>
            <p className="mt-2 text-gray-600">
              Start your free 7-day trial and see what it's like to have an AI that actually does things.
            </p>
            <a href="/app/onboarding" className="btn-primary mt-6 inline-block">
              Get Started Free
            </a>
          </div>
        </div>
      </article>
    </>
  );
}
