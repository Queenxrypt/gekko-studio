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
      <Link href="/discover" className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-cherry">
        <span aria-hidden="true">←</span> Discover
      </Link>
      <header className="relative mt-4 overflow-hidden rounded-[2.25rem] bg-stone px-6 py-10 sm:px-10">
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-56 rounded-full bg-blush" />
        <div aria-hidden="true" className="absolute -right-4 -bottom-20 size-40 rounded-full bg-butter" />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">{section.name}</h1>
          <p className="mt-3 max-w-[48ch] text-lg">{section.purpose}</p>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
            Portfolio reads your Solana wallet and shows what it holds right now: exact amounts, and live CoinGecko token
            prices where they are available. It shows a total only when every balance was read and every recognised
            holding has a live price. It never moves funds.
          </p>
        </div>
      </header>
      <KeyTerms className="mt-5" terms={["wallet", "network", "mint", "tokenised-product"]} />
      <PortfolioView />
    </PageFrame>
  );
}
