import { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

export default function OnboardingSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const integration = searchParams.get('integration');

  useEffect(() => {
    // Auto-redirect back to onboarding after showing success
    const timer = setTimeout(() => {
      navigate('/app/onboarding');
    }, 2000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm text-center max-w-md">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-8 h-8 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">
          {integration === 'google' ? 'Google Connected!' : 'Success!'}
        </h1>
        <p className="text-gray-600">
          Redirecting you back to setup...
        </p>
      </div>
    </div>
  );
}
