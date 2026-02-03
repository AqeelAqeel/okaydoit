const steps = [
  {
    number: '01',
    title: 'Text your AI',
    description: 'Connect via WhatsApp or Telegram. Just message like you would a friend or assistant.',
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
      </svg>
    ),
  },
  {
    number: '02',
    title: 'It understands',
    description: 'Your AI knows context, remembers preferences, and figures out exactly what you need.',
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
      </svg>
    ),
  },
  {
    number: '03',
    title: 'Work gets done',
    description: 'Emails sent. Meetings scheduled. Documents created. You go about your day.',
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
      </svg>
    ),
  },
];

export default function HowItWorks() {
  return (
    <section className="section bg-gray-50">
      <div className="container-tight">
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="heading-2 text-gray-900">
            Simpler than you think
          </h2>
          <p className="mt-4 text-lg text-gray-600 text-balance">
            No apps to learn. No interfaces to navigate.
            Just a conversation that gets things done.
          </p>
        </div>

        <div className="mt-16 lg:mt-20">
          <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                {/* Connector line */}
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute top-16 left-1/2 w-full h-0.5 bg-gradient-to-r from-brand-300 to-brand-100" />
                )}

                <div className="relative bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                  {/* Step number */}
                  <div className="absolute -top-4 left-8 bg-brand-500 text-white text-sm font-bold px-3 py-1 rounded-full">
                    {step.number}
                  </div>

                  <div className="mt-4 w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center text-brand-600">
                    {step.icon}
                  </div>

                  <h3 className="mt-6 text-xl font-semibold text-gray-900">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-gray-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Example conversation */}
        <div className="mt-16 lg:mt-20 bg-white rounded-2xl border border-gray-200 p-6 lg:p-8 max-w-2xl mx-auto">
          <p className="text-sm text-gray-500 mb-4">Real conversation example:</p>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 text-xs font-medium shrink-0">
                You
              </div>
              <div className="bg-gray-100 rounded-2xl rounded-tl-md px-4 py-3">
                <p className="text-gray-800">"Email my team that I'll be out tomorrow, reschedule any meetings"</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-brand-500 rounded-full flex items-center justify-center text-white text-xs font-medium shrink-0">
                AI
              </div>
              <div className="bg-brand-50 rounded-2xl rounded-tl-md px-4 py-3">
                <p className="text-gray-800">Done! Sent "Out Tomorrow" email to your team (12 people). Rescheduled 3 meetings to Thursday. Anything else?</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
