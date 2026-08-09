import type { Metadata } from "next";
import "./globals.css";

import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },
  description: "Role-based lead management system for Responsive Industries.",
  applicationName: APP_NAME,
  keywords: [
    "Responsive Industries",
    "lead management",
    "CRM",
    "sales operations",
    "internal dashboard",
  ],
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[var(--background)] text-[var(--text-main)]">
        {children}
      </body>
    </html>
  );
}
