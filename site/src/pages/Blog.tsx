import SEO from '../components/seo/SEO';
import BlogCard from '../components/blog/BlogCard';
import { getAllPosts } from '../content/posts';

export default function Blog() {
  const posts = getAllPosts();

  return (
    <>
      <SEO
        title="Blog"
        description="Learn how to get more done with AI. Tips, tutorials, and updates from the OkayDoIt team."
        canonical="/blog"
      />

      <section className="section">
        <div className="container-tight">
          {/* Header */}
          <div className="max-w-2xl">
            <h1 className="heading-1 text-gray-900">Blog</h1>
            <p className="mt-4 text-xl text-gray-600">
              Learn how AI can simplify your daily tasks. Tips, guides, and product updates.
            </p>
          </div>

          {/* Posts Grid */}
          <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>

          {/* Newsletter CTA */}
          <div className="mt-20 bg-gray-50 rounded-2xl p-8 lg:p-12 text-center">
            <h2 className="text-2xl font-bold text-gray-900">Stay in the loop</h2>
            <p className="mt-2 text-gray-600 max-w-lg mx-auto">
              Get the latest tips on AI productivity and OkayDoIt updates delivered to your inbox.
            </p>
            <form className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              />
              <button type="submit" className="btn-primary whitespace-nowrap">
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
