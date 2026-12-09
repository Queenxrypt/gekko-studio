import type { ReactNode } from "react";

/** Content frame shared by every section page (inside the shell's <main>). */
export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
      {children}
    </div>
  );
}
