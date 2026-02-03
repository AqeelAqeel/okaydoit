import { Link } from 'react-router-dom';
import type { BlogPost } from '../../content/posts';

interface BlogCardProps {
  post: BlogPost;
}

export default function BlogCard({ post }: BlogCardProps) {
  return (
    <article className="group">
      <Link
        to={`/blog/${post.slug}`}
        className="block bg-white rounded-2xl border border-gray-100 overflow-hidden hover:border-brand-200 hover:shadow-lg hover:shadow-brand-500/5 transition-all duration-300"
      >
        {/* Thumbnail placeholder */}
        <div className="h-48 bg-gradient-to-br from-brand-100 to-brand-50 flex items-center justify-center">
          <div className="w-16 h-16 bg-brand-200 rounded-2xl flex items-center justify-center">
            <svg className="w-8 h-8 text-brand-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
        </div>

        <div className="p-6">
          {/* Tags */}
          <div className="flex gap-2 mb-3">
            {post.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="px-2 py-1 text-xs font-medium bg-brand-50 text-brand-700 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold text-gray-900 group-hover:text-brand-600 transition-colors">
            {post.title}
          </h2>

          {/* Description */}
          <p className="mt-2 text-gray-600 line-clamp-2">
            {post.description}
          </p>

          {/* Meta */}
          <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
            <span>{post.date}</span>
            <span>{post.readingTime}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
