import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/reset-password-form";

export const dynamic = "force-dynamic";

export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password Reset"
      title="Set a new password"
      description="Choose a new password for your Responsive Industries lead management account."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
