import { AppShell } from "@/components/app-shell";
import { requireUser, userCanImport } from "@/lib/auth";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireUser();
  const canImport = userCanImport(user);

  return (
    <AppShell
      canImport={canImport}
      leadScope={user.leadScope}
      role={user.role}
      userEmail={user.email}
      userFullName={user.fullName}
    >
      {children}
    </AppShell>
  );
}
