import type { ReactNode } from "react";

import { RilBrand } from "@/components/ril-brand";

interface AuthShellProps {
  children: ReactNode;
  eyebrow?: string;
  title: ReactNode;
  description: string;
}

export function AuthShell({
  children,
  eyebrow = "Internal Tool",
  title,
  description,
}: AuthShellProps) {
  return (
    <main className="min-h-screen bg-[#f0f2f7] p-2.5 sm:p-3 lg:p-4">
      <div className="mx-auto grid min-h-[calc(100vh-1.25rem)] max-w-[1500px] overflow-hidden rounded-[18px] border border-[#d9e2ed] bg-white shadow-[0_18px_48px_rgba(11,24,54,0.08)] sm:min-h-[calc(100vh-1.5rem)] lg:min-h-[calc(100vh-2rem)] lg:grid-cols-[0.92fr_1.08fr]">
        <section className="flex min-h-[34vh] flex-col bg-[#0b1338] px-6 py-8 text-white sm:min-h-[38vh] sm:px-8 sm:py-10 lg:min-h-full lg:px-14 lg:pb-14 lg:pt-18 xl:px-[4.5rem] xl:pb-16 xl:pt-[4.75rem]">
          <div className="mt-12 max-w-xl pb-1 sm:mt-auto lg:pb-10">
            <RilBrand tone="light" compact />
            <p className="mt-6 text-[0.72rem] font-medium uppercase tracking-[0.42em] text-white/44">
              {eyebrow}
            </p>
            <h1 className="mt-5 text-[2.35rem] font-semibold leading-[1.02] tracking-[-0.05em] sm:text-[2.85rem] lg:mt-6 lg:text-[4rem]">
              CRM System
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-[#93a0c0] sm:text-base sm:leading-8">
              Track, manage, and convert inbound enquiries through one structured internal workspace.
            </p>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-8 sm:px-8 sm:py-10 lg:px-14">
          <div className="w-full max-w-[32rem]">
            <p className="text-[0.72rem] font-medium uppercase tracking-[0.3em] text-[#7387ab]">
              {eyebrow}
            </p>
            <h2 className="mt-4 text-[2.1rem] font-semibold tracking-[-0.04em] text-[#071b56] sm:text-[2.45rem] lg:text-[3rem]">
              {title}
            </h2>
            <p className="mt-3 text-base text-[#60708d]">{description}</p>

            <div className="mt-8 sm:mt-10">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
