"use client";

import { useState, useTransition } from "react";

import { SourceBadge } from "@/components/source-badge";
import type { ImportCommitResult, ImportDestination, ImportPreviewResult } from "@/lib/types";

interface ImportWorkspaceProps {
  fixedDestination?: ImportDestination;
}

export function ImportWorkspace({ fixedDestination }: ImportWorkspaceProps) {
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [result, setResult] = useState<ImportCommitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handlePreview = async (formData: FormData) => {
    setError(null);
    setResult(null);

    const response = await fetch("/api/imports/preview", {
      method: "POST",
      body: formData,
    });

    const payload = await response.json();
    if (!response.ok) {
      setPreview(null);
      setError(payload.error ?? "Unable to preview the import file.");
      return;
    }

    setPreview(payload as ImportPreviewResult);
  };

  const handleCommit = async () => {
    if (!preview) return;

    setError(null);
    startTransition(async () => {
      const response = await fetch("/api/imports/commit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileName: preview.fileName,
          importDestination: preview.importDestination,
          rows: preview.normalizedRows,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Import failed.");
        return;
      }

      setResult(payload as ImportCommitResult);
      setPreview(null);
    });
  };

  return (
    <div className="space-y-6">
      <form
        action={async (formData) => {
          await handlePreview(formData);
        }}
        className="rounded-[24px] border border-dashed border-[var(--line-strong)] bg-[var(--surface-muted)] p-4 sm:rounded-[28px] sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-main)]">Import CSV or Excel</h3>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-subtle)]">
              Upload `.csv`, `.xls`, or `.xlsx` files. The system auto-maps common headers,
              validates required fields, and flags duplicate email, phone, and company values
              before anything is saved.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {fixedDestination ? (
              <>
                <input type="hidden" name="destination" value={fixedDestination} />
                <div className="field flex min-h-[44px] min-w-[210px] items-center bg-white font-semibold text-[var(--text-main)]">
                  {getDestinationLabel(fixedDestination)} only
                </div>
              </>
            ) : (
              <select name="destination" className="field min-w-[210px]" defaultValue="standard" required>
                <option value="standard">Leads: CMS / Email / DashLoc / Meta</option>
                <option value="indiamart">IndiaMART Leads</option>
                <option value="export">Export Leads</option>
              </select>
            )}
            <input name="file" type="file" accept=".csv,.xls,.xlsx" className="block max-w-full text-sm text-[var(--text-subtle)]" required />
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--accent-strong)] px-5 text-sm font-semibold text-white transition hover:bg-[var(--accent)] sm:min-w-[170px]"
            >
              Preview import
            </button>
          </div>
        </div>
      </form>

      {error ? <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {result ? (
        <div className="rounded-[24px] border border-emerald-200 bg-emerald-50 p-4 sm:rounded-[28px] sm:p-6">
          <h3 className="text-lg font-semibold text-emerald-900">Import complete</h3>
          <div className="mt-4 grid gap-4 grid-cols-2 xl:grid-cols-4">
            <MetricBox label="Total rows" value={result.totalRows} />
            <MetricBox label="Imported" value={result.importedRows} />
            <MetricBox label="Duplicates" value={result.duplicateRows} />
            <MetricBox label="Failed" value={result.failedRows} />
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="space-y-4 rounded-[24px] border border-[var(--line)] bg-white p-4 shadow-[0_18px_40px_rgba(23,60,70,0.06)] sm:rounded-[28px] sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text-main)]">Preview: {preview.fileName}</h3>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#637795]">
                Destination: {getDestinationLabel(preview.importDestination)}
              </p>
              <p className="mt-2 text-sm text-[var(--text-subtle)]">
                Imported candidates {preview.importedCandidates} of {preview.totalRows}. Duplicate rows: {preview.duplicateRows}. Failed rows: {preview.failedRows}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCommit}
              disabled={isPending}
              className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--accent-strong)] px-5 text-sm font-semibold text-white transition hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? "Importing..." : "Save imported leads"}
            </button>
          </div>

          <div className="space-y-3 lg:hidden">
            {preview.previewRows.slice(0, 15).map((row) => (
              <article key={row.rowNumber} className="rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-main)]">
                      Row {row.rowNumber}: {row.data.customer_name || "Unnamed"}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-faint)]">{row.data.company_name || "No company"}</p>
                  </div>
                  <span
                    className={[
                      "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
                      row.state === "ready"
                        ? "bg-emerald-100 text-emerald-700"
                        : row.state === "duplicate"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-700",
                    ].join(" ")}
                  >
                    {row.state}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <PreviewInfo label="Source" value={row.data.source ? <SourceBadge source={row.data.source} /> : "Missing"} />
                  <PreviewInfo label="Contact" value={row.data.email || row.data.phone || "Missing"} />
                  <PreviewInfo label="Issues" value={[...row.errors, ...row.duplicateReasons].join(" ") || "Ready to import"} />
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto lg:block">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--text-faint)]">
                  <th className="px-3 py-3">Row</th>
                  <th className="px-3 py-3">State</th>
                  <th className="px-3 py-3">Customer / Company</th>
                  <th className="px-3 py-3">Source</th>
                  <th className="px-3 py-3">Contact</th>
                  <th className="px-3 py-3">Issues</th>
                </tr>
              </thead>
              <tbody>
                {preview.previewRows.slice(0, 15).map((row) => (
                  <tr key={row.rowNumber} className="border-b border-[var(--line)] last:border-0">
                    <td className="px-3 py-4 font-medium text-[var(--text-main)]">{row.rowNumber}</td>
                    <td className="px-3 py-4">
                      <span
                        className={[
                          "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
                          row.state === "ready"
                            ? "bg-emerald-100 text-emerald-700"
                            : row.state === "duplicate"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-700",
                        ].join(" ")}
                      >
                        {row.state}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-[var(--text-main)]">
                      {row.data.customer_name || "Unnamed"}<br />
                      <span className="text-xs text-[var(--text-faint)]">{row.data.company_name || "No company"}</span>
                    </td>
                    <td className="px-3 py-4 text-[var(--text-subtle)]">
                      {row.data.source ? <SourceBadge source={row.data.source} /> : "Missing"}
                    </td>
                    <td className="px-3 py-4 text-[var(--text-subtle)]">
                      {row.data.email || row.data.phone || "Missing"}
                    </td>
                    <td className="px-3 py-4 text-[var(--text-subtle)]">
                      {[...row.errors, ...row.duplicateReasons].join(" ") || "Ready to import"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {preview.previewRows.length > 15 ? (
            <p className="text-sm text-[var(--text-faint)]">
              Showing the first 15 rows of the preview. The import summary covers the full file.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function MetricBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white/70 px-4 py-4">
      <p className="text-xs uppercase tracking-[0.18em] text-emerald-700">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-emerald-950">{value}</p>
    </div>
  );
}

function PreviewInfo({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-white px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">{label}</p>
      <div className="mt-1.5 text-sm font-medium leading-6 text-[var(--text-main)]">{value}</div>
    </div>
  );
}

function getDestinationLabel(destination: ImportPreviewResult["importDestination"]) {
  if (destination === "indiamart") return "IndiaMART Leads";
  if (destination === "export") return "Export Leads";
  return "Leads: CMS / Email / DashLoc / Meta";
}
