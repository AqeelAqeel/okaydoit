import { Link } from 'react-router-dom';

export function App() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <nav className="px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="font-bold text-xl text-gray-900">OkayDoIt</div>
        <div className="flex gap-4">
          <Link to="/onboarding" className="btn-secondary">
            Get Started
          </Link>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Your AI Assistant,
            <br />
            <span className="text-brand-600">Always On</span>
          </h1>

          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
            Text your personal AI agent. It handles your email, calendar, and tasks
            automatically. No apps to install. No commands to learn.
          </p>

          <Link to="/onboarding" className="btn-primary text-lg">
            Create Your Agent
          </Link>
        </div>

        <div className="mt-24 grid md:grid-cols-3 gap-8">
          <FeatureCard
            title="Just Text It"
            description="Message your agent on WhatsApp or Telegram. It understands what you need and takes action."
          />
          <FeatureCard
            title="It Takes Action"
            description="Sends emails. Schedules meetings. Coordinates calendars. Drafts professional responses."
          />
          <FeatureCard
            title="Always Learning"
            description="Remembers your preferences, contacts, and context across every conversation."
          />
        </div>

        <div className="mt-24">
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">
            Common Use Cases
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <UseCaseCard
              example='"Schedule a call with Sarah next week"'
              result="Checks both calendars, finds open slots, sends invite with video link"
            />
            <UseCaseCard
              example='"Follow up with the team about the project"'
              result="Drafts personalized emails to each member, sends when you approve"
            />
            <UseCaseCard
              example='"What meetings do I have tomorrow?"'
              result="Summarizes your schedule with key details and prep notes"
            />
            <UseCaseCard
              example='"Reschedule my 2pm to Thursday"'
              result="Moves the meeting, notifies all attendees, updates your calendar"
            />
          </div>
        </div>
      </main>
    </div>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="card">
      <h3 className="font-semibold text-lg text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function UseCaseCard({ example, result }: { example: string; result: string }) {
  return (
    <div className="card">
      <p className="text-gray-900 font-medium mb-2">{example}</p>
      <p className="text-sm text-gray-500">{result}</p>
    </div>
  );
}
