"use client";

import { AppErrorScreen } from "@/components/app-error-screen";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <AppErrorScreen error={error} reset={reset} />
      </body>
    </html>
  );
}
