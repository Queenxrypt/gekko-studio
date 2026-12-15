import type { Metadata } from "next";
import Link from "next/link";
import { KeyTerms } from "@/components/education/KeyTerms";
import { PageFrame } from "@/components/shell/PageFrame";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { getSection } from "@/lib/sections";

export const metadata: Metadata = { title: "Portfolio | Gekko Studio" };

export default function PortfolioPage() {
  const section = getSection("portfolio");
  return (
    <PageFrame>
      <Link href="/discover" className="-my-0.5 inline-flex items-center gap-1 py-0.5 text-sm font-semibold text-ink hover:text-brand-hover">
        <span aria-hidden="true">←</span> Discover
      </Link>
      <header className="relative mt-4 overflow-hidden rounded-[2.25rem] bg-stone px-6 py-6 sm:px-10 sm:py-7">
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-28 rounded-full bg-lavender sm:-top-14 sm:-right-14 sm:size-44" />
        <div aria-hidden="true" className="absolute -right-4 -bottom-14 size-20 rounded-full bg-butter sm:-right-6 sm:-bottom-[4.5rem] sm:size-32" />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">{section.name}</h1>
          <p className="mt-3 max-w-[48ch] text-lg">{section.purpose}</p>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
            Portfolio reads your Solana wallet and shows what it holds right now: exact amounts, and live CoinGecko token
            prices where they are available. It shows a total only when every balance was read and every recognised
            holding has a live price. It never moves funds.
          </p>
          <div className="mt-3">
            <KeyTerms />
          </div>
        </div>
      </header>
      <PortfolioView />
    </PageFrame>
  );
}
