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
 * - "top": horizontal list for the sticky desktop header.
 * - "bottom": fixed bottom bar for mobile.
 * Active state is derived from the URL. Rendered inside Suspense by the shell
 * because usePathname can suspend on request-time dynamic params.
 */
export function PrimaryNav({ variant }: { variant: "top" | "bottom" }) {
  return <NavList variant={variant} pathname={usePathname()} />;
}

/** Hook-free list, also used as the Suspense fallback (no active state). */
export function NavList({
  variant,
  pathname,
}: {
  variant: "top" | "bottom";
  pathname: string | null;
}) {
  if (variant === "top") {
    return (
      <ul className="flex items-center gap-1">
        {SECTIONS.map((section) => {
          const active = isActive(pathname, section);
          return (
            <li key={section.id}>
              <Link
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-[0.95rem] font-medium transition-colors ${
                  active
                    ? "bg-brand text-ivory"
                    : "text-ink hover:bg-lavender/60"
                }`}
              >
                <SectionIcon id={section.id} className="size-[1.1rem] shrink-0" />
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
                active ? "text-brand" : "text-ink-muted"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-lavender" : ""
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
