import { CreateUserForm } from "@/components/create-user-form";
import { LEAD_SCOPE_LABELS, ROLE_LABELS } from "@/lib/constants";
import { requireRole } from "@/lib/auth";
import { updateUserRoleAction, toggleUserActiveAction } from "@/lib/actions/user-actions";
import { getUsersForManagement } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";

export default async function UsersPage() {
  await requireRole(["super_admin"]);
  const users = await getUsersForManagement();

  return (
    <div className="space-y-6">
      <section className="section-card">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--text-faint)]">User administration</p>
        <h2 className="mt-3 text-[1.8rem] font-semibold text-[var(--text-main)] sm:text-3xl">Create, assign roles, and deactivate access</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--text-subtle)]">
          Super Admin controls are kept server-side. Passwords are handled by Supabase Auth and
          are never exposed back to the client after creation.
        </p>
      </section>

      <section className="section-card">
        <h3 className="text-2xl font-semibold text-[var(--text-main)]">Create a user</h3>
        <div className="mt-6">
          <CreateUserForm />
        </div>
      </section>

      <section className="section-card">
        <h3 className="text-[1.45rem] font-semibold text-[var(--text-main)] sm:text-2xl">Team directory</h3>

        <div className="mt-6 space-y-3 lg:hidden">
          {users.map((user) => (
            <article key={user.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="text-base font-semibold text-[var(--text-main)]">{user.full_name}</h4>
                  <p className="mt-1 break-all text-sm text-[var(--text-subtle)]">{user.email}</p>
                </div>
                <span className="inline-flex rounded-full border border-[#dbe4ef] bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#102452]">
                  {getUserAccessLabel(user)}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <UserInfo label="Status" value={user.is_active ? "Active" : "Inactive"} />
                <UserInfo label="Lead access" value={LEAD_SCOPE_LABELS[user.lead_scope]} />
                <UserInfo label="Import access" value={getImportAccessLabel(user.can_import_indiamart)} />
                <UserInfo label="Last login" value={formatDateTime(user.last_login_at)} />
              </div>

              <div className="mt-4 space-y-3">
                <form action={updateUserRoleAction} className="flex flex-col gap-3 sm:flex-row">
                  <input type="hidden" name="userId" value={user.id} />
                  <select name="role" defaultValue={user.role} className="field sm:min-w-44">
                    {Object.entries(ROLE_LABELS).map(([role, label]) => (
                      <option key={role} value={role}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select name="leadScope" defaultValue={user.lead_scope} className="field sm:min-w-44">
                    {Object.entries(LEAD_SCOPE_LABELS).map(([scope, label]) => (
                      <option key={scope} value={scope}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    name="importAccess"
                    defaultValue={user.can_import_indiamart ? "indiamart" : "none"}
                    className="field sm:min-w-48"
                  >
                    <option value="none">No import profile</option>
                    <option value="indiamart">IndiaMART Importer</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--text-main)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Save access
                  </button>
                </form>

                <form action={toggleUserActiveAction}>
                  <input type="hidden" name="userId" value={user.id} />
                  <input type="hidden" name="nextState" value={String(!user.is_active)} />
                  <button
                    type="submit"
                    className="w-full rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--text-main)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {user.is_active ? "Deactivate user" : "Activate user"}
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 hidden overflow-x-auto lg:block">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[var(--text-faint)]">
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">Role & lead access</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Last login</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-[var(--line)] last:border-0">
                  <td className="px-3 py-4 font-medium text-[var(--text-main)]">{user.full_name}</td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">{user.email}</td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">
                    <form action={updateUserRoleAction} className="flex min-w-[650px] gap-3">
                      <input type="hidden" name="userId" value={user.id} />
                      <select name="role" defaultValue={user.role} className="field min-w-44">
                        {Object.entries(ROLE_LABELS).map(([role, label]) => (
                          <option key={role} value={role}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <select name="leadScope" defaultValue={user.lead_scope} className="field min-w-44">
                        {Object.entries(LEAD_SCOPE_LABELS).map(([scope, label]) => (
                          <option key={scope} value={scope}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <select
                        name="importAccess"
                        defaultValue={user.can_import_indiamart ? "indiamart" : "none"}
                        className="field min-w-48"
                      >
                        <option value="none">No import profile</option>
                        <option value="indiamart">IndiaMART Importer</option>
                      </select>
                      <button
                        type="submit"
                        className="rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--text-main)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        Save
                      </button>
                    </form>
                  </td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">
                    {user.is_active ? "Active" : "Inactive"}
                  </td>
                  <td className="px-3 py-4 text-[var(--text-subtle)]">{formatDateTime(user.last_login_at)}</td>
                  <td className="px-3 py-4">
                    <form action={toggleUserActiveAction}>
                      <input type="hidden" name="userId" value={user.id} />
                      <input type="hidden" name="nextState" value={String(!user.is_active)} />
                      <button
                        type="submit"
                        className="rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--text-main)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        {user.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function UserInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-white px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">{label}</p>
      <p className="mt-1.5 text-sm font-medium text-[var(--text-main)]">{value}</p>
    </div>
  );
}

function getUserAccessLabel(user: { can_import_indiamart: boolean; role: keyof typeof ROLE_LABELS }) {
  return user.can_import_indiamart ? "IndiaMART Importer" : ROLE_LABELS[user.role];
}

function getImportAccessLabel(canImportIndiaMart: boolean) {
  return canImportIndiaMart ? "IndiaMART only" : "None";
}
