import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, type Agent, type WorkspaceFiles } from '../api';

export function Dashboard() {
  const [searchParams] = useSearchParams();
  const agentId = searchParams.get('agentId');

  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'memory' | 'actions'>('actions');

  // Chat state
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'agent'; text: string }>>([]);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Memory state
  const [workspace, setWorkspace] = useState<WorkspaceFiles>({});
  const [editingFile, setEditingFile] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  // Poll agent status
  useEffect(() => {
    if (!agentId) return;

    const fetchAgent = async () => {
      try {
        const data = await api.getAgent(agentId);
        setAgent(data);
        setLoading(false);
      } catch (err) {
        console.error('Failed to fetch agent:', err);
        setLoading(false);
      }
    };

    fetchAgent();
    const interval = setInterval(fetchAgent, 10000);
    return () => clearInterval(interval);
  }, [agentId]);

  // Load workspace when viewing memory
  useEffect(() => {
    if (activeTab === 'memory' && agentId && agent?.status === 'active') {
      api.getWorkspace(agentId).then(setWorkspace).catch(console.error);
    }
  }, [activeTab, agentId, agent?.status]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !agentId || sending) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setMessages((prev) => [...prev, { role: 'user', text: userMessage }]);
    setSending(true);

    try {
      const { response } = await api.sendMessage(agentId, userMessage);
      setMessages((prev) => [...prev, { role: 'agent', text: response }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'agent', text: 'Sorry, something went wrong. Please try again.' }]);
    } finally {
      setSending(false);
    }
  };

  const handleQuickAction = async (prompt: string) => {
    if (!agentId) return;
    setActiveTab('chat');
    setInputValue(prompt);
  };

  const handleSaveWorkspaceFile = async () => {
    if (!editingFile || !agentId) return;
    await api.updateWorkspaceFile(agentId, editingFile, editContent);
    setWorkspace((prev) => ({ ...prev, [editingFile]: editContent }));
    setEditingFile(null);
  };

  if (!agentId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">No agent specified</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="px-6 py-4 bg-white border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <span className="font-bold text-xl text-gray-900">OkayDoIt</span>
          <div className="flex items-center gap-4">
            {agent && <ChannelStatus agent={agent} />}
            <AgentStatusBadge status={agent?.status || 'provisioning'} />
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {loading ? (
          <LoadingState />
        ) : agent?.status === 'active' ? (
          <>
            {/* Tabs */}
            <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
              <TabButton active={activeTab === 'actions'} onClick={() => setActiveTab('actions')}>
                Quick Actions
              </TabButton>
              <TabButton active={activeTab === 'chat'} onClick={() => setActiveTab('chat')}>
                Chat
              </TabButton>
              <TabButton active={activeTab === 'memory'} onClick={() => setActiveTab('memory')}>
                Memory
              </TabButton>
            </div>

            {/* Quick Actions */}
            {activeTab === 'actions' && (
              <div className="space-y-6">
                <div className="card">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Try These Commands
                  </h2>
                  <p className="text-gray-600 mb-6">
                    Text your agent on WhatsApp, or click to try in the web chat.
                  </p>

                  <div className="grid md:grid-cols-2 gap-4">
                    <QuickActionCard
                      title="Check your schedule"
                      example="What's on my calendar this week?"
                      onClick={() => handleQuickAction("What's on my calendar this week?")}
                    />
                    <QuickActionCard
                      title="Schedule a meeting"
                      example="Schedule a call with [name] on Thursday"
                      onClick={() => handleQuickAction('Schedule a call with ')}
                    />
                    <QuickActionCard
                      title="Draft an email"
                      example="Draft an email to [name] about [topic]"
                      onClick={() => handleQuickAction('Draft an email to ')}
                    />
                    <QuickActionCard
                      title="Set a reminder"
                      example="Remind me to call mom at 5pm"
                      onClick={() => handleQuickAction('Remind me to ')}
                    />
                    <QuickActionCard
                      title="Search the web"
                      example="Search for the best restaurants near me"
                      onClick={() => handleQuickAction('Search for ')}
                    />
                    <QuickActionCard
                      title="Summarize your day"
                      example="Give me a summary of my day"
                      onClick={() => handleQuickAction('Give me a summary of my day')}
                    />
                  </div>
                </div>

                <div className="card">
                  <h3 className="font-semibold text-gray-900 mb-4">Agent Info</h3>
                  <div className="space-y-3 text-sm">
                    <InfoRow label="Agent ID" value={agent.id} />
                    <InfoRow label="Tier" value={agent.tier} />
                    <InfoRow label="Status" value={agent.status} status />
                    <InfoRow
                      label="WhatsApp"
                      value={agent.channels.whatsapp?.connected ? 'Connected' : 'Not connected'}
                      status={agent.channels.whatsapp?.connected}
                    />
                  </div>

                  <div className="border-t mt-6 pt-6 flex gap-3">
                    <button onClick={() => api.pauseAgent(agent.id)} className="btn-secondary text-sm">
                      Pause Agent
                    </button>
                    {!agent.channels.whatsapp?.connected && (
                      <button className="btn-primary text-sm">
                        Connect WhatsApp
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Chat */}
            {activeTab === 'chat' && (
              <div className="card h-[600px] flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.length === 0 && (
                    <div className="text-center text-gray-500 py-12">
                      Start a conversation with your agent
                    </div>
                  )}
                  {messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                          msg.role === 'user'
                            ? 'bg-brand-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {sending && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 text-gray-500 px-4 py-2 rounded-2xl">
                        Thinking...
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="border-t p-4">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type a message..."
                      className="input flex-1"
                      disabled={sending}
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={sending || !inputValue.trim()}
                      className="btn-primary"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Memory */}
            {activeTab === 'memory' && (
              <div className="space-y-4">
                {Object.entries(workspace).map(([filename, content]) => (
                  <div key={filename} className="card">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-gray-900">{filename}</h3>
                      {editingFile === filename ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingFile(null)}
                            className="text-sm text-gray-500 hover:text-gray-700"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSaveWorkspaceFile}
                            className="text-sm text-brand-600 font-medium"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setEditingFile(filename);
                            setEditContent(content);
                          }}
                          className="text-sm text-brand-600"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {editingFile === filename ? (
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full h-64 p-3 font-mono text-sm border rounded-lg"
                      />
                    ) : (
                      <pre className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg overflow-auto max-h-64">
                        {content}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : agent?.status === 'paused' ? (
          <div className="card text-center py-12">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Agent Paused</h2>
            <p className="text-gray-600 mb-6">Your agent is paused to save costs.</p>
            <button onClick={() => api.resumeAgent(agent.id)} className="btn-primary">
              Resume Agent
            </button>
          </div>
        ) : (
          <LoadingState message={agent?.status === 'provisioning' ? 'Provisioning GPU...' : 'Starting agent...'} />
        )}
      </main>
    </div>
  );
}

function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="card text-center py-12">
      <div className="animate-spin w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full mx-auto mb-4" />
      <p className="text-gray-600">{message}</p>
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
        active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
      }`}
    >
      {children}
    </button>
  );
}

function AgentStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: 'bg-green-100 text-green-700',
    provisioning: 'bg-yellow-100 text-yellow-700',
    starting: 'bg-yellow-100 text-yellow-700',
    paused: 'bg-gray-100 text-gray-700',
    terminated: 'bg-red-100 text-red-700',
    error: 'bg-red-100 text-red-700',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-sm font-medium ${colors[status] || colors.provisioning}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function ChannelStatus({ agent }: { agent: Agent }) {
  const whatsappConnected = agent.channels.whatsapp?.connected;

  return (
    <div className="flex items-center gap-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${whatsappConnected ? 'bg-green-500' : 'bg-gray-300'}`} />
      <span className="text-gray-600">WhatsApp</span>
    </div>
  );
}

function QuickActionCard({
  title,
  example,
  onClick,
}: {
  title: string;
  example: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="text-left p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
    >
      <p className="font-medium text-gray-900">{title}</p>
      <p className="text-sm text-gray-500 mt-1">"{example}"</p>
    </button>
  );
}

function InfoRow({ label, value, status }: { label: string; value: string; status?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-600">{label}</span>
      <span className={status === true ? 'text-green-600 font-medium' : status === false ? 'text-gray-400' : 'text-gray-900'}>
        {value}
      </span>
    </div>
  );
}
