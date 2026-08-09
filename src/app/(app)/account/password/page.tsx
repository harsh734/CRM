import { ChangePasswordForm } from "@/components/change-password-form";
import { requireUser } from "@/lib/auth";

export default async function ChangePasswordPage() {
  const user = await requireUser();

  return (
    <section className="space-y-5">
      <div className="section-card space-y-4 rounded-[14px] px-5 py-5 sm:px-6 sm:py-6">
        <div className="space-y-2">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-[#7488ab]">
            Account Security
          </p>
          <h1 className="text-[2.1rem] font-semibold tracking-[-0.04em] text-[#102452] sm:text-[2.45rem]">
            Change password
          </h1>
          <p className="max-w-3xl text-sm text-[var(--text-subtle)] sm:text-base">
            Update the password for <span className="font-semibold text-[#102452]">{user.fullName}</span>. Your other access and role settings will stay unchanged.
          </p>
        </div>
      </div>

      <div className="section-card rounded-[14px] px-5 py-5 sm:px-6 sm:py-6">
        <ChangePasswordForm />
      </div>
    </section>
  );
}
