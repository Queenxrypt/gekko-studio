import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { GekkoLogo } from "@/components/brand/GekkoLogo";
import { NavList, PrimaryNav } from "./PrimaryNav";

/**
 * Shared application shell.
 * Desktop (lg and up): persistent left sidebar.
 * Mobile and tablet: compact top bar plus fixed bottom navigation.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-stone px-5 py-7 lg:flex">
        <Link href="/discover" aria-label="Gekko Studio, go to Discover">
          <GekkoLogo />
        </Link>
        <nav aria-label="Primary" className="mt-10">
          <Suspense fallback={<NavList variant="sidebar" pathname={null} />}>
            <PrimaryNav variant="sidebar" />
          </Suspense>
        </nav>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ivory/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <Link href="/discover" aria-label="Gekko Studio, go to Discover">
          <GekkoLogo className="scale-90 origin-left" />
        </Link>
      </header>

      {/* Single main landmark: Next keeps previously visited routes mounted
          but hidden, so pages must not each render their own id="main". */}
      <main id="main" tabIndex={-1} className="min-w-0 pb-[calc(6rem+env(safe-area-inset-bottom))] focus:outline-none lg:pb-0">
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-stone/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <Suspense fallback={<NavList variant="bottom" pathname={null} />}>
          <PrimaryNav variant="bottom" />
        </Suspense>
      </nav>
    </div>
  );
}
