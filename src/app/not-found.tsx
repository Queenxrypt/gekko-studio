import type { Metadata } from "next";
import Link from "next/link";
import { GekkoMark } from "@/components/brand/GekkoLogo";
import { PageFrame } from "@/components/shell/PageFrame";

export const metadata: Metadata = { title: "Page not found | Gekko Studio" };

/** Shown inside the app shell for unknown URLs and unknown assets. */
export default function NotFound() {
  return (
    <PageFrame>
      <section
        aria-labelledby="not-found-heading"
        className="relative isolate overflow-hidden rounded-[2.25rem] bg-cherry px-6 pt-10 pb-44 text-ivory sm:px-10 md:pb-14 lg:px-14 lg:pt-14"
      >
        <div aria-hidden="true" className="absolute -right-16 -bottom-20 -z-10 size-56 rounded-full bg-butter md:size-72" />
        <GekkoMark className="absolute right-6 bottom-6 -z-10 size-24 rotate-12 md:right-12 md:bottom-10 md:size-32" />
        <p className="text-xs font-bold tracking-[0.25em] uppercase">Error 404</p>
        <h1
          id="not-found-heading"
          className="mt-3 max-w-[12ch] font-display text-[2.9rem] leading-[0.95] font-extrabold tracking-[-0.045em] sm:text-7xl"
        >
          This page isn’t here.
        </h1>
        <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-ivory/95">
          The link may be wrong, or the asset may not be in the Gekko Studio catalogue.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            href="/discover"
            className="rounded-full bg-ivory px-6 py-3 font-semibold text-ink hover:bg-butter focus-visible:outline-ivory"
          >
            Back to Discover
          </Link>
          <Link href="/compare" className="font-semibold underline underline-offset-4 hover:text-butter focus-visible:outline-ivory">
            Compare products
          </Link>
        </div>
      </section>
    </PageFrame>
  );
}
