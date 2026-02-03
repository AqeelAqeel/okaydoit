import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api, type Agent, type QRCodeEvent } from '../../api';

type Step = 'brain' | 'checkout' | 'provisioning' | 'whatsapp' | 'ready';

const BRAINS = [
  { id: 'gpt4', name: 'GPT-4o', desc: 'OpenAI flagship', icon: '🧠' },
  { id: 'claude', name: 'Claude', desc: 'Anthropic', icon: '🎭' },
  { id: 'glm', name: 'GLM-4', desc: 'Open source', icon: '🔮' },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [step, setStep] = useState<Step>('brain');
  const [error, setError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const [userId] = useState(() => {
    const stored = localStorage.getItem('okaydoit_user_id');
    if (stored) return stored;
    const newId = `user_${Date.now()}`;
    localStorage.setItem('okaydoit_user_id', newId);
    return newId;
  });

  const [selectedBrain, setSelectedBrain] = useState(() => {
    return localStorage.getItem('okaydoit_selected_brain') || 'gpt4';
  });
  const [useOwnKey, setUseOwnKey] = useState(() => {
    return localStorage.getItem('okaydoit_use_own_key') === 'true';
  });
  const [ownApiKey, setOwnApiKey] = useState(() => {
    return localStorage.getItem('okaydoit_own_api_key') || '';
  });
  const [agent, setAgent] = useState<Agent | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);

  // Handle Stripe checkout return
  useEffect(() => {
    const checkoutStatus = searchParams.get('checkout');
    const sessionId = searchParams.get('session_id');

    if (checkoutStatus === 'success' && sessionId) {
      setStep('checkout');
      // Verify the session and proceed
      api.verifyCheckoutSession(sessionId, userId)
        .then(async () => {
          // Clear the URL params
          setSearchParams({});
          // Proceed to provisioning
          setStep('provisioning');
          const brain = localStorage.getItem('okaydoit_selected_brain') || 'gpt4';
          const useKey = localStorage.getItem('okaydoit_use_own_key') === 'true';
          const apiKey = localStorage.getItem('okaydoit_own_api_key') || undefined;

          const newAgent = await api.createAgent(userId, {
            brain,
            apiKey: useKey ? apiKey : undefined,
          });
          setAgent(newAgent);
          localStorage.setItem('okaydoit_agent_id', newAgent.id);
          // Clean up stored preferences
          localStorage.removeItem('okaydoit_selected_brain');
          localStorage.removeItem('okaydoit_use_own_key');
          localStorage.removeItem('okaydoit_own_api_key');
        })
        .catch((err) => {
          setError(String(err));
          setStep('brain');
          setSearchParams({});
        });
    } else if (checkoutStatus === 'canceled') {
      setSearchParams({});
      setError('Checkout was canceled. Please try again.');
    }
  }, [searchParams, userId, setSearchParams]);

  // Check for existing agent
  useEffect(() => {
    // Don't check if we're handling checkout return
    if (searchParams.get('checkout')) return;

    api.getAgentByUser(userId).then(existing => {
      if (existing && existing.status !== 'terminated') {
        setAgent(existing);
        localStorage.setItem('okaydoit_agent_id', existing.id);
        if (existing.status === 'active') {
          if (existing.whatsappConnected) {
            navigate('/app/dashboard');
          } else {
            setStep('whatsapp');
          }
        } else {
          setStep('provisioning');
        }
      }
    }).catch(() => {});
  }, [userId, navigate, searchParams]);

  const handleContinue = async () => {
    if (useOwnKey && !ownApiKey.trim()) {
      setError('Enter your API key');
      return;
    }

    setError(null);
    setIsRedirecting(true);

    // Store preferences for after checkout
    localStorage.setItem('okaydoit_selected_brain', selectedBrain);
    localStorage.setItem('okaydoit_use_own_key', String(useOwnKey));
    if (useOwnKey && ownApiKey) {
      localStorage.setItem('okaydoit_own_api_key', ownApiKey);
    }

    try {
      // Create Stripe checkout session and redirect
      const { url } = await api.createCheckoutSession(userId);
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start checkout');
      setIsRedirecting(false);
    }
  };

  // Poll during provisioning
  useEffect(() => {
    if (step !== 'provisioning' || !agent) return;
    const poll = setInterval(async () => {
      try {
        const updated = await api.getAgent(agent.id);
        setAgent(updated);
        if (updated.status === 'active') setStep('whatsapp');
        else if (updated.status === 'error') {
          setError(updated.error || 'Setup failed');
          setStep('brain');
        }
      } catch {}
    }, 3000);
    return () => clearInterval(poll);
  }, [step, agent]);

  // WhatsApp QR
  const startQR = useCallback(() => {
    if (!agent) return;
    setQrCode(null);
    return api.subscribeToWhatsAppQR(agent.id, (e: QRCodeEvent) => {
      if (e.type === 'qr') setQrCode(e.data || null);
      else if (e.type === 'connected') setStep('ready');
      else if (e.type === 'timeout') setQrCode(null);
    });
  }, [agent]);

  useEffect(() => {
    if (step === 'whatsapp' && agent) return startQR();
  }, [step, agent, startQR]);

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-block">
            <h1 className="text-3xl font-bold">OkayDoIt</h1>
          </Link>
          <p className="text-gray-400 mt-1">Your AI runtime</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Pick Your Brain */}
        {step === 'brain' && (
          <div className="space-y-6">
            <div className="text-center">
              {/* Placeholder for robot/zombie image */}
              <div className="w-32 h-32 mx-auto mb-4 bg-gray-800 rounded-2xl border-2 border-dashed border-gray-700 flex items-center justify-center">
                <span className="text-4xl">🤖</span>
              </div>
              <h2 className="text-xl font-semibold">Pick your brain</h2>
              <p className="text-gray-400 text-sm mt-1">Choose the AI engine for your agent</p>
            </div>

            {/* Brain options */}
            <div className="space-y-2">
              {BRAINS.map((brain) => (
                <button
                  key={brain.id}
                  onClick={() => setSelectedBrain(brain.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                    selectedBrain === brain.id
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-800 bg-gray-900 hover:border-gray-700'
                  }`}
                >
                  <span className="text-2xl">{brain.icon}</span>
                  <div className="text-left">
                    <p className="font-medium">{brain.name}</p>
                    <p className="text-sm text-gray-500">{brain.desc}</p>
                  </div>
                  {selectedBrain === brain.id && (
                    <div className="ml-auto w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* BYOK toggle */}
            <div className="pt-4 border-t border-gray-800">
              <button
                onClick={() => setUseOwnKey(!useOwnKey)}
                className="text-sm text-gray-400 hover:text-white flex items-center gap-2"
              >
                <span className={`w-4 h-4 rounded border ${useOwnKey ? 'bg-blue-500 border-blue-500' : 'border-gray-600'}`}>
                  {useOwnKey && <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                </span>
                Bring your own API key
              </button>

              {useOwnKey && (
                <input
                  type="password"
                  value={ownApiKey}
                  onChange={(e) => setOwnApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="mt-3 w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-blue-500 outline-none"
                />
              )}
            </div>

            {/* Continue */}
            <button
              onClick={handleContinue}
              disabled={isRedirecting}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 disabled:cursor-not-allowed rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {isRedirecting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Redirecting to checkout...
                </>
              ) : (
                'Continue → $29/mo'
              )}
            </button>

            <p className="text-center text-xs text-gray-500">
              Flat fee for runtime. {useOwnKey ? 'You pay API costs directly.' : 'API usage included.'}
            </p>
          </div>
        )}

        {/* Checkout verification */}
        {step === 'checkout' && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-6 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
            <h2 className="text-xl font-semibold mb-2">Verifying payment...</h2>
            <p className="text-gray-400">Setting up your subscription</p>
          </div>
        )}

        {/* Provisioning */}
        {step === 'provisioning' && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-6 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <h2 className="text-xl font-semibold mb-2">Spinning up your agent</h2>
            <p className="text-gray-400">~30 seconds...</p>
          </div>
        )}

        {/* WhatsApp QR */}
        {step === 'whatsapp' && (
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">Connect WhatsApp</h2>
            <p className="text-gray-400 mb-6">Scan with your phone</p>

            <div className="flex justify-center mb-6">
              {qrCode ? (
                <div className="p-4 bg-white rounded-2xl">
                  <img src={`data:image/png;base64,${qrCode}`} alt="QR" className="w-56 h-56" />
                </div>
              ) : (
                <div className="w-64 h-64 bg-gray-800 rounded-2xl flex items-center justify-center">
                  <div className="animate-pulse text-gray-500">Loading QR...</div>
                </div>
              )}
            </div>

            <p className="text-sm text-gray-500 mb-6">
              WhatsApp → Settings → Linked Devices → Link
            </p>

            <button onClick={() => navigate('/app/dashboard')} className="text-gray-400 hover:text-white text-sm">
              Skip for now
            </button>
          </div>
        )}

        {/* Ready */}
        {step === 'ready' && (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2">You're live!</h2>
            <p className="text-gray-400 mb-6">Text your agent on WhatsApp</p>
            <button
              onClick={() => navigate('/app/dashboard')}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-semibold"
            >
              Open Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
