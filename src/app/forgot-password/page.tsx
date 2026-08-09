import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password Support"
      title="Forgot password"
      description="Enter your work email and we will send you a secure password reset link."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
