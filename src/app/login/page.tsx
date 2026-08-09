import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Internal Tool"
      title="Welcome back"
      description="Sign in to your account to continue."
    >
      <LoginForm />
    </AuthShell>
  );
}
