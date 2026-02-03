import { Link } from 'react-router-dom';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-50 border-t border-gray-100">
      <div className="container-tight py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-brand-400 to-brand-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">OK</span>
              </div>
              <span className="text-xl font-bold text-gray-900">OkayDoIt</span>
            </Link>
            <p className="mt-4 text-gray-600 max-w-sm">
              Your personal AI assistant that actually gets things done.
              Just text what you want.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Product</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <a href="/app/onboarding" className="text-gray-600 hover:text-gray-900 transition-colors">
                  Get Started
                </a>
              </li>
              <li>
                <Link to="/blog" className="text-gray-600 hover:text-gray-900 transition-colors">
                  Blog
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Resources</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/blog/what-is-clawdbot" className="text-gray-600 hover:text-gray-900 transition-colors">
                  What is ClawdBot?
                </Link>
              </li>
              <li>
                <Link to="/blog/clawdbot-ai" className="text-gray-600 hover:text-gray-900 transition-colors">
                  ClawdBot AI
                </Link>
              </li>
              <li>
                <Link to="/blog/moltbot" className="text-gray-600 hover:text-gray-900 transition-colors">
                  MoltBot
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-center text-gray-500 text-sm">
            &copy; {currentYear} OkayDoIt. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
