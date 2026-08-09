import { ImportWorkspace } from "@/components/import-workspace";
import { isIndiaMartOnlyImporter, requireImportAccess } from "@/lib/auth";
import { getRecentImportBatches } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";

export default async function ImportsPage() {
  const user = await requireImportAccess();
  const indiaMartOnly = isIndiaMartOnlyImporter(user);
  const batches = await getRecentImportBatches(user);

  return (
    <div className="space-y-4">
      <section className="section-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
              Bulk Intake
            </p>
            <h2 className="mt-1 text-[1.75rem] font-semibold tracking-[-0.04em] text-[var(--text-main)] sm:text-[1.95rem]">
              {indiaMartOnly
                ? "Import IndiaMART Leads with Preview and Validation"
                : "Import Lead Files with Preview and Validation"}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-subtle)]">
              Review every file before saving. The system auto-maps common headers, validates
              required columns, detects duplicate email, phone, and company values, and stores the
              final result in an audit-ready batch log.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-md border border-[#dbe4ef] bg-[#f6f9fd] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5c6f89]">
              CSV / XLS / XLSX
            </span>
            <span className="inline-flex rounded-md border border-[#dbe4ef] bg-[#f6f9fd] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#102452]">
              {indiaMartOnly ? "IndiaMART Only" : "Admin Only"}
            </span>
          </div>
        </div>
      </section>

      <ImportWorkspace fixedDestination={indiaMartOnly ? "indiamart" : undefined} />

      <section className="section-card">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
          {indiaMartOnly ? "Your recent IndiaMART batches" : "Recent batches"}
        </p>
        <div className="mt-4 space-y-3 lg:hidden">
          {batches.map((batch) => (
            <article key={batch.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-4">
              <h3 className="text-sm font-semibold text-[var(--text-main)]">{batch.file_name}</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <BatchInfo label="Imported" value={String(batch.imported_rows)} />
                <BatchInfo label="Duplicates" value={String(batch.duplicate_rows)} />
                <BatchInfo label="Failed" value={String(batch.failed_rows)} />
                <BatchInfo label="Created" value={formatDateTime(batch.created_at)} />
              </div>
            </article>
          ))}
        </div>

        <div className="mt-4 hidden overflow-x-auto lg:block">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[var(--text-faint)]">
                <th className="px-3 py-3">File</th>
                <th className="px-3 py-3">Imported</th>
                <th className="px-3 py-3">Duplicates</th>
                <th className="px-3 py-3">Failed</th>
                <th className="px-3 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((batch) => (
                <tr key={batch.id} className="border-b border-[var(--line)] last:border-0">
                  <td className="px-3 py-4 font-medium text-[var(--text-main)]">{batch.file_name}</td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">{batch.imported_rows}</td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">{batch.duplicate_rows}</td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">{batch.failed_rows}</td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">{formatDateTime(batch.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function BatchInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-white px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">{label}</p>
      <p className="mt-1.5 text-sm font-medium text-[var(--text-main)]">{value}</p>
    </div>
  );
}
