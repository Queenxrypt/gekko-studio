import Link from "next/link";
import type { ReactNode } from "react";
import { KeyTerms } from "@/components/education/KeyTerms";
import { SECTIONS } from "@/lib/sections";

const HEADING = "font-display text-xl font-bold tracking-tight";
const LINK = "font-semibold text-ivory underline decoration-lavender/70 decoration-2 underline-offset-4 hover:text-lavender hover:decoration-lavender";

/**
 * Site-wide footer: Explore, About Gekko, Information. Near-black (ink) with
 * ivory text and lavender links. Focus rings are lavender here, because brand green is
 * too dark against ink to see. Product-specific terms stay on product and
 * Trade pages; this holds only what applies to all of Gekko.
 */
export function SiteFooter() {
  return (
    <footer className="mt-12 bg-ink text-ivory [&_:focus-visible:not(dialog_*)]:outline-lavender">
      <div className="mx-auto grid w-full max-w-[90rem] gap-x-12 gap-y-9 px-4 py-10 text-sm leading-relaxed sm:px-6 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.2fr)_minmax(0,1.6fr)] lg:px-10 lg:py-12">
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className={HEADING}>
            Explore
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 md:grid-cols-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <Link href={s.href} className="inline-block py-0.5 font-semibold hover:text-lavender hover:underline hover:decoration-2 hover:underline-offset-4">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="footer-about">
          <h2 id="footer-about" className={HEADING}>
            About Gekko
          </h2>
          <p className="mt-3 max-w-[42ch] text-ivory/85">
            Gekko Studio helps you discover, compare and plan with tokenised stocks, ETFs and commodities on Solana.
          </p>
          <p className="mt-3 max-w-[42ch] font-semibold">Gekko never holds your tokens. They stay in your own wallet.</p>
        </section>

        <section aria-labelledby="footer-information">
          <h2 id="footer-information" className={HEADING}>
            Information
          </h2>
          <div className="mt-3">
            <KeyTerms className="text-lavender hover:text-ivory" />
          </div>
          <ul className="mt-3 max-w-[56ch] space-y-2.5 text-ivory/85">
            <li>
              <strong className="text-ivory">Risk.</strong> Prices can fall, and you may not always be able to sell. Each issuer sets its
              own terms and can restrict its tokens.
            </li>
            <li>
              <strong className="text-ivory">Listed isn’t approved.</strong> Being listed isn’t approval to buy, a recommendation or
              investment advice.
            </li>
            <li>
              <strong className="text-ivory">Data.</strong> <External href="https://www.coingecko.com">Data provided by CoinGecko</External>{" "}
              and <External href="https://www.geckoterminal.com">On-chain data provided by GeckoTerminal</External>.
            </li>
          </ul>
        </section>
      </div>
    </footer>
  );
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
