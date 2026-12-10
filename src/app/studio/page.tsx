import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/shell/PageFrame";
import { StudioView } from "@/components/studio/StudioView";
import { getSection } from "@/lib/sections";

export const metadata: Metadata = { title: "Studio | Gekko Studio" };

export default function StudioPage() {
  const section = getSection("studio");

  return (
    <PageFrame>
      <Link href="/discover" className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-cherry">
        <span aria-hidden="true">←</span> Discover
      </Link>
      <header className="relative mt-4 overflow-hidden rounded-[2.25rem] bg-stone px-6 py-10 sm:px-10">
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-56 rounded-full bg-blush" />
        <div aria-hidden="true" className="absolute -right-4 -bottom-20 size-40 rounded-full bg-butter" />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">{section.name}</h1>
          <p className="mt-3 max-w-[48ch] text-lg">{section.purpose}</p>
          <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
            Pick a hypothetical amount and split it across the tokenised products you have added. Try two versions side
            by side. It is a planning space only: nothing is bought, deposited or held, no wallet is needed, and nothing
            here is a recommendation.
          </p>
        </div>
      </header>

      <StudioView />
    </PageFrame>
  );
}
