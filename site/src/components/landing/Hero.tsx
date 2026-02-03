export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-brand-200 rounded-full opacity-30 blur-3xl" />
        <div className="absolute top-1/2 -left-20 w-60 h-60 bg-brand-100 rounded-full opacity-40 blur-3xl" />
      </div>

      <div className="relative container-tight section">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Text Content */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-100 text-brand-700 text-sm font-medium mb-6">
              <span className="w-2 h-2 bg-brand-500 rounded-full animate-pulse" />
              Your personal AI is ready
            </div>

            <h1 className="heading-1 text-gray-900">
              <span className="block">Okay,</span>
              <span className="block text-brand-600">go do it.</span>
            </h1>

            <p className="mt-6 text-lg lg:text-xl text-gray-600 max-w-xl mx-auto lg:mx-0 text-balance">
              Just text what you want. Your AI handles email, calendar, documents,
              and tasks. No apps. No commands. Just conversation.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <a href="/app/onboarding" className="btn-primary text-base lg:text-lg px-8 py-4">
                Try Free for 7 Days
              </a>
              <button className="btn-secondary text-base lg:text-lg px-8 py-4 group">
                <span>See how it works</span>
                <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </button>
            </div>

            <p className="mt-6 text-sm text-gray-500">
              No credit card required. Works with WhatsApp & Telegram.
            </p>
          </div>

          {/* Phone Mockup */}
          <div className="relative flex justify-center lg:justify-end">
            <div className="relative">
              {/* Phone Frame */}
              <div className="w-72 lg:w-80 bg-gray-900 rounded-[3rem] p-3 shadow-2xl shadow-gray-900/20">
                <div className="bg-white rounded-[2.5rem] overflow-hidden">
                  {/* Status Bar */}
                  <div className="h-8 bg-gray-100 flex items-center justify-center">
                    <div className="w-20 h-4 bg-gray-900 rounded-full" />
                  </div>

                  {/* Chat UI */}
                  <div className="p-4 space-y-3 min-h-[400px] lg:min-h-[480px] bg-gradient-to-b from-gray-50 to-white">
                    {/* User Message */}
                    <div className="flex justify-end">
                      <div className="bg-brand-500 text-white px-4 py-2 rounded-2xl rounded-tr-md max-w-[80%] text-sm">
                        Schedule a call with Sarah for next Tuesday afternoon
                      </div>
                    </div>

                    {/* AI Response */}
                    <div className="flex justify-start">
                      <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-2xl rounded-tl-md max-w-[80%] text-sm">
                        <p>Done! I've scheduled a 30-min call with Sarah for Tuesday at 2pm.</p>
                        <p className="mt-2 text-gray-500 text-xs">Calendar invite sent to both of you.</p>
                      </div>
                    </div>

                    {/* User Message */}
                    <div className="flex justify-end">
                      <div className="bg-brand-500 text-white px-4 py-2 rounded-2xl rounded-tr-md max-w-[80%] text-sm">
                        Also remind me to prep for it Monday evening
                      </div>
                    </div>

                    {/* AI Response */}
                    <div className="flex justify-start">
                      <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-2xl rounded-tl-md max-w-[80%] text-sm">
                        Reminder set for Monday 6pm: "Prep for Sarah call"
                      </div>
                    </div>

                    {/* Typing indicator */}
                    <div className="flex justify-start">
                      <div className="bg-gray-100 px-4 py-3 rounded-2xl rounded-tl-md">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating badges */}
              <div className="absolute -left-8 top-20 bg-white rounded-xl shadow-lg p-3 flex items-center gap-3 animate-pulse">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Email sent</p>
                  <p className="text-sm font-medium text-gray-900">Report to team</p>
                </div>
              </div>

              <div className="absolute -right-4 bottom-32 bg-white rounded-xl shadow-lg p-3 flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-brand-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Meeting booked</p>
                  <p className="text-sm font-medium text-gray-900">Tue 2:00 PM</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
