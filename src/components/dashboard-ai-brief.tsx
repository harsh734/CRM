"use client";

import { useEffect, useState } from "react";

import type { AiDashboardInsight } from "@/lib/types";

export function DashboardAiBrief() {
  const [insight, setInsight] = useState<AiDashboardInsight | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  async function generateBrief() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/dashboard", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
      });

      const payload = (await response.json()) as { error?: string; insight?: AiDashboardInsight };

      if (!response.ok || !payload.insight) {
        throw new Error(payload.error || "Unable to generate AI brief.");
      }

      setInsight(payload.insight);
      setLastUpdated(
        new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kolkata",
        }).format(new Date()),
      );
    } catch (caughtError) {
      setError(getFriendlyInsightError(caughtError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void generateBrief();
  }, []);

  return (
    <section className="section-card">
      <div className="tracker-toolbar">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
            CRM Insight Summary
          </p>
          <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">
            Live management intelligence
          </h3>
          <p className="mt-1 text-sm text-[var(--text-subtle)]">
            Automatically prepared from the current pipeline for admin review.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {lastUpdated ? (
            <span className="text-xs font-medium text-[var(--text-faint)]">
              Updated {lastUpdated}
            </span>
          ) : null}
          <button
            type="button"
            onClick={generateBrief}
            disabled={loading}
            className="inline-flex min-h-9 items-center justify-center rounded-md border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--text-main)] transition hover:border-[var(--highlight)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Updating..." : "Refresh Insight"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {insight ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
              Overview
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--text-main)]">{insight.overview}</p>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="rounded-lg border border-[var(--line)] bg-white px-4 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                Immediate actions
              </p>
              <div className="mt-3 space-y-3">
                {insight.immediateActions.length > 0 ? (
                  insight.immediateActions.map((action) => (
                    <div key={`${action.leadId}-${action.title}`} className="rounded-lg border border-[#e8edf5] bg-[#f8fbff] px-3 py-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6f8199]">
                        {action.leadId}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--text-main)]">{action.title}</p>
                      <p className="mt-1 text-sm leading-6 text-[var(--text-subtle)]">{action.reason}</p>
                      <p className="mt-2 text-sm font-medium text-[#1b3a73]">{action.nextStep}</p>
                    </div>
                  ))
                ) : (
                  <EmptyState text="No immediate actions were flagged." />
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--line)] bg-white px-4 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                Pipeline risks
              </p>
              <div className="mt-3 space-y-2">
                {insight.pipelineRisks.length > 0 ? (
                  insight.pipelineRisks.map((risk) => (
                    <div key={risk} className="rounded-lg border border-[#f2e2b8] bg-[#fffaf0] px-3 py-3 text-sm leading-6 text-[var(--text-main)]">
                      {risk}
                    </div>
                  ))
                ) : (
                  <EmptyState text="No major risks were highlighted." />
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--line)] bg-white px-4 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                Admin recommendations
              </p>
              <div className="mt-3 space-y-2">
                {insight.adminRecommendations.length > 0 ? (
                  insight.adminRecommendations.map((recommendation) => (
                    <div key={recommendation} className="rounded-lg border border-[#e8edf5] bg-[#f8fbff] px-3 py-3 text-sm leading-6 text-[var(--text-main)]">
                      {recommendation}
                    </div>
                  ))
                ) : (
                  <EmptyState text="No admin recommendations were returned." />
                )}
              </div>
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-8 text-sm text-[var(--text-subtle)]">
          Preparing the latest CRM insight for the current lead pipeline...
        </div>
      ) : !error ? (
        <div className="mt-4 rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-muted)] px-4 py-8 text-sm text-[var(--text-subtle)]">
          The CRM insight summary will appear here automatically.
        </div>
      ) : null}
    </section>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-muted)] px-3 py-4 text-sm text-[var(--text-subtle)]">
      {text}
    </div>
  );
}

function getFriendlyInsightError(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Unable to prepare the CRM insight right now.";

  if (
    /invalid input|expected|too big|too small|gemini returned invalid json|gemini returned an empty response/i.test(
      message,
    )
  ) {
    return "The CRM insight could not be prepared in a clean format just now. Please refresh once.";
  }

  return message;
}
