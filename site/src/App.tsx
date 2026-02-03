import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import Blog from './pages/Blog';
import ClawdBotAI from './pages/posts/ClawdBotAI';
import WhatIsClawdBot from './pages/posts/WhatIsClawdBot';
import WhatIsMoltBot from './pages/posts/WhatIsMoltBot';
import MoltBot from './pages/posts/MoltBot';

// App pages (no marketing layout)
import Onboarding from './pages/app/Onboarding';
import Dashboard from './pages/app/Dashboard';
import OnboardingSuccess from './pages/app/OnboardingSuccess';

export default function App() {
  return (
    <Routes>
      {/* Marketing site with layout */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/clawdbot-ai" element={<ClawdBotAI />} />
        <Route path="blog/what-is-clawdbot" element={<WhatIsClawdBot />} />
        <Route path="blog/what-is-moltbot" element={<WhatIsMoltBot />} />
        <Route path="blog/moltbot" element={<MoltBot />} />
      </Route>

      {/* App routes (no marketing layout) */}
      <Route path="/app/onboarding" element={<Onboarding />} />
      <Route path="/app/onboarding/success" element={<OnboardingSuccess />} />
      <Route path="/app/dashboard" element={<Dashboard />} />
    </Routes>
  );
}
