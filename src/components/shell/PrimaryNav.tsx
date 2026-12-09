"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS, type Section } from "@/lib/sections";
import { SectionIcon } from "./SectionIcon";

function isActive(pathname: string | null, section: Section): boolean {
  if (!pathname) return false;
  return pathname === section.href || pathname.startsWith(`${section.href}/`);
}

/**
 * Primary navigation for the five sections.
 * - "sidebar": vertical list for the persistent desktop sidebar.
 * - "bottom": fixed bottom bar for mobile.
 * Active state is derived from the URL. Rendered inside Suspense by the shell
 * because usePathname can suspend on request-time dynamic params.
 */
export function PrimaryNav({ variant }: { variant: "sidebar" | "bottom" }) {
  return <NavList variant={variant} pathname={usePathname()} />;
}

/** Hook-free list, also used as the Suspense fallback (no active state). */
export function NavList({
  variant,
  pathname,
}: {
  variant: "sidebar" | "bottom";
  pathname: string | null;
}) {
  if (variant === "sidebar") {
    return (
      <ul className="flex flex-col gap-1">
        {SECTIONS.map((section) => {
          const active = isActive(pathname, section);
          return (
            <li key={section.id}>
              <Link
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-full px-4 py-2.5 text-[0.95rem] font-medium transition-colors ${
                  active
                    ? "bg-cherry text-ivory"
                    : "text-ink hover:bg-blush/60"
                }`}
              >
                <SectionIcon id={section.id} className="size-5 shrink-0" />
                {section.name}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="grid grid-cols-5">
      {SECTIONS.map((section) => {
        const active = isActive(pathname, section);
        return (
          <li key={section.id}>
            <Link
              href={section.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 px-1 pt-2 pb-2.5 text-[0.7rem] font-semibold ${
                active ? "text-cherry" : "text-ink-muted"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-blush" : ""
                }`}
              >
                <SectionIcon id={section.id} className="size-5" />
              </span>
              {section.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
