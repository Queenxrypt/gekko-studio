import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { GekkoLogo } from "@/components/brand/GekkoLogo";
import { NavList, PrimaryNav } from "./PrimaryNav";
import { SiteFooter } from "./SiteFooter";

/**
 * Shared application shell.
 * Desktop (lg and up): sticky top bar with the logo and the five sections.
 * Mobile and tablet: the same bar with the logo only, plus fixed bottom navigation.
 * The bar's height is --header-height in globals.css, which also keeps
 * scrolled-to and focused elements clear of it.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 h-[var(--header-height)] border-b border-line bg-ivory/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full w-full max-w-[90rem] items-center justify-between gap-8 px-4 sm:px-6 lg:px-10">
          <Link href="/discover" aria-label="Gekko Studio, go to Discover">
            <GekkoLogo className="origin-left scale-90 lg:scale-100" />
          </Link>
          <nav aria-label="Primary" className="hidden lg:block">
            <Suspense fallback={<NavList variant="top" pathname={null} />}>
              <PrimaryNav variant="top" />
            </Suspense>
          </nav>
        </div>
      </header>

      {/* Single main landmark: Next keeps previously visited routes mounted
          but hidden, so pages must not each render their own id="main". */}
      <main id="main" tabIndex={-1} className="w-full min-w-0 flex-1 focus:outline-none">
        {children}
      </main>

      <SiteFooter />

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
