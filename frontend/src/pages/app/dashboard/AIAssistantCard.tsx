import { ArrowRight, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { ROUTES } from '@/constants/routes';
import { suggestedPrompts } from '@/mocks';

/**
 * AIAssistantCard — the premium dashboard widget for the assistant (the chat
 * page itself is a later sprint). A rich brand-gradient panel with suggested
 * prompts; tapping a prompt routes into the assistant carrying the query, so
 * the flagship AI experience feels present and immediate (Blueprint §12.3).
 */
export function AIAssistantCard() {
  const navigate = useNavigate();

  const ask = (prompt: string) => {
    void navigate(`${ROUTES.app.assistant}?q=${encodeURIComponent(prompt)}`);
  };

  return (
    <section className="bg-brand-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-lg sm:p-7">
      {/* Ambient texture layers — subtle, on-brand. */}
      <div className="bg-grid absolute inset-0 opacity-30" aria-hidden />
      <div
        className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-white/10 blur-2xl"
        aria-hidden
      />

      <div className="relative">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">AI Assistant</h2>
            <p className="text-xs text-white/70">Grounded in approved knowledge</p>
          </div>
        </div>

        <p className="mt-4 text-sm text-white/85">
          Get instant, cited answers to your IT questions — no ticket required.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {suggestedPrompts.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              onClick={() => ask(prompt.prompt)}
              className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              {prompt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void navigate(ROUTES.app.assistant)}
          className="group text-brand-700 mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition-[transform,background-color] hover:-translate-y-px hover:bg-white/95 active:translate-y-0"
        >
          Open AI Assistant
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </button>
      </div>
    </section>
  );
}
