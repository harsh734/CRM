"use client";

import Link from "next/link";
import { MessageCircle, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { AiCopilotReply, AppRole, LeadScope } from "@/lib/types";

interface DashboardCopilotProps {
  leadScope: LeadScope;
  role: AppRole;
}

interface CopilotHistoryItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  reply?: AiCopilotReply;
}

export function DashboardCopilot({ leadScope, role }: DashboardCopilotProps) {
  const [open, setOpen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [messages, setMessages] = useState<CopilotHistoryItem[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const promptOptions = useMemo(() => getCopilotPrompts(role, leadScope), [role, leadScope]);

  const promptChips = useMemo(() => {
    const dynamicPrompts = messages
      .flatMap((message) => (message.reply ? message.reply.suggestedPrompts : []))
      .filter(Boolean);

    return Array.from(new Set([...promptOptions, ...dynamicPrompts])).slice(0, 6);
  }, [messages, promptOptions]);

  const showPromptSuggestions = !hasInteracted && query.trim().length === 0;

  async function submitPrompt(promptText: string) {
    const trimmedPrompt = promptText.trim();

    if (trimmedPrompt.length < 3 || loading) {
      return;
    }

    setHasInteracted(true);

    const nextMessages = [
      ...messages,
      {
        id: `user-${Date.now()}`,
        role: "user" as const,
        text: trimmedPrompt,
      },
    ];

    setMessages(nextMessages);
    setQuery("");
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/ai/copilot", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          message: trimmedPrompt,
          history: nextMessages
            .slice(-6)
            .map((message) => ({ role: message.role, content: message.text })),
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        reply?: AiCopilotReply;
      };

      if (!response.ok || !payload.reply) {
        throw new Error(payload.error || "CRM Copilot could not answer right now.");
      }

      const reply = payload.reply;

      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: reply.answer,
          reply,
        },
      ]);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "CRM Copilot could not answer right now.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close CRM Copilot" : "Open CRM Copilot"}
        onClick={() => setOpen((current) => !current)}
        className="fixed bottom-5 right-5 z-50 inline-flex h-15 w-15 items-center justify-center rounded-[1.25rem] border border-white/60 bg-gradient-to-br from-[#102452] via-[#153762] to-[#1c5e9d] text-white shadow-[0_20px_50px_rgba(16,36,82,0.3)] transition hover:-translate-y-0.5 hover:scale-[1.02] lg:bottom-6 lg:right-6"
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
      </button>

      {open ? (
        <div className="fixed inset-0 z-40 bg-[#07142a66] backdrop-blur-[2px]" onClick={() => setOpen(false)} />
      ) : null}

      <aside
        className={`fixed bottom-24 right-4 z-50 flex max-h-[min(76vh,820px)] w-[min(430px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white/80 shadow-[0_28px_80px_rgba(16,36,64,0.22)] transition duration-300 ease-out backdrop-blur-2xl lg:bottom-28 lg:right-6 ${
          open
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-6 scale-[0.98] opacity-0"
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/70 bg-white/75 px-4 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#102452] to-[#1c5e9d] text-white shadow-[0_12px_30px_rgba(16,36,82,0.25)]">
                <MessageCircle size={18} />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
                  CRM Copilot
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-[var(--text-main)]">
                  Day-to-day assistant
                </h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-[var(--text-subtle)]">
              Ask about follow-ups, quotations, assigned work, and daily lead movement from anywhere in the CRM.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close CRM Copilot panel"
            onClick={() => setOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/70 bg-white/80 text-[#102452] transition hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>

        {showPromptSuggestions ? (
          <div className="border-b border-white/60 px-4 py-3">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6f8199]">
              <Sparkles size={13} />
              Suggested prompts
            </div>
            <div className="flex flex-wrap gap-2">
              {promptChips.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void submitPrompt(prompt)}
                  disabled={loading}
                  className="inline-flex items-center rounded-full border border-white/70 bg-white/75 px-3 py-2 text-xs font-medium text-[#22406f] transition hover:border-[var(--highlight)] hover:bg-white disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {messages.length > 0 ? (
            <div className="space-y-3">
              {messages.map((message) => (
                <article
                  key={message.id}
                  className={`rounded-2xl border px-4 py-4 ${
                    message.role === "assistant"
                      ? "border-white/70 bg-white/72"
                      : "border-white/70 bg-white/88"
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                    {message.role === "assistant" ? "CRM Copilot" : "You"}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-main)]">{message.text}</p>

                  {message.reply ? (
                    <div className="mt-4 space-y-3">
                      {message.reply.highlights.length > 0 ? (
                        <div className="rounded-2xl border border-white/70 bg-white/80 px-4 py-4 shadow-[0_10px_24px_rgba(13,27,42,0.04)]">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                            Highlights
                          </p>
                          <div className="mt-3 space-y-2">
                            {message.reply.highlights.map((highlight) => (
                              <div
                                key={highlight}
                                className="rounded-xl border border-white/70 bg-white/84 px-3 py-3 text-sm leading-6 text-[var(--text-main)]"
                              >
                                {highlight}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {message.reply.leadReferences.length > 0 ? (
                        <div className="rounded-2xl border border-white/70 bg-white/80 px-4 py-4 shadow-[0_10px_24px_rgba(13,27,42,0.04)]">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                            Leads to review
                          </p>
                          <div className="mt-3 space-y-3">
                            {message.reply.leadReferences.map((lead) => (
                              <div
                                key={`${lead.leadId}-${lead.company}`}
                                className="rounded-xl border border-white/70 bg-white/84 px-3 py-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <Link
                                    href={`/leads/${lead.leadId}`}
                                    onClick={() => setOpen(false)}
                                    className="text-sm font-semibold text-[#1b3a73] transition hover:text-[var(--highlight)]"
                                  >
                                    {lead.company}
                                  </Link>
                                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6f8199]">
                                    {lead.leadId}
                                  </span>
                                </div>
                                <p className="mt-2 text-xs leading-5 text-[var(--text-subtle)]">
                                  {lead.whyItMatters}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#56687f]">
                                  <span>Status: {lead.status}</span>
                                  <span>Priority: {lead.priority}</span>
                                  <span>Assigned: {lead.assignedPerson}</span>
                                  <span>Follow-up: {lead.nextFollowUp}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : !hasInteracted ? (
            <div className="flex h-full min-h-36 items-center justify-center rounded-xl border border-dashed border-[#dbe4ef] bg-[#f8fbff] px-5 text-center text-sm leading-6 text-[var(--text-subtle)]">
              Ask a CRM question or choose a suggested prompt to begin.
            </div>
          ) : null}
          {error ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}
        </div>

        <form
          className="border-t border-[#e5e8ef] bg-white px-4 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submitPrompt(query);
          }}
        >
          <textarea
            value={query}
            onChange={(event) => {
              const nextValue = event.target.value;
              setQuery(nextValue);

              if (nextValue.trim().length > 0) {
                setHasInteracted(true);
              }
            }}
            placeholder="Ask CRM Copilot about follow-ups, hot leads, quotations, or assigned work..."
            className="min-h-24 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--text-main)] outline-none transition focus:border-[var(--highlight)]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-faint)]">
              Copilot answers only from CRM data visible to your login.
            </p>
            <button
              type="submit"
              disabled={loading || query.trim().length < 3}
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-[var(--highlight)] px-4 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {loading ? "Thinking..." : "Ask Copilot"}
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}

function getCopilotPrompts(role: AppRole, leadScope: LeadScope) {
  if (leadScope === "export") {
    return [
      "Which export leads need follow-up today?",
      "Show hot export leads with no quotation sent",
      "Which export leads are under negotiation?",
      "What should I review first in the export pipeline?",
    ];
  }

  if (leadScope === "indiamart") {
    return [
      "Which IndiaMART leads need follow-up today?",
      "Show hot IndiaMART leads with no quotation sent",
      "Which assigned IndiaMART leads have weak notes?",
      "What should I review first in the IndiaMART pipeline?",
    ];
  }

  if (role === "sales_user") {
    return [
      "Which of my leads need follow-up today?",
      "Show hot leads with no quotation sent",
      "Which assigned leads have weak notes?",
      "What should I work on first today?",
    ];
  }

  return [
    "Which leads need follow-up today?",
    "Show hot leads with no quotation sent",
    "What changed in the pipeline today?",
    "Which assigned leads have weak notes?",
  ];
}
