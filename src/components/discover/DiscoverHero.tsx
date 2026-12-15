/**
 * Editorial hero for Discover, directly on the ivory page (no card). Headline
 * and supporting copy are approved verbatim.
 *
 * The section spans the full width of <main> so the arcs can run off the
 * right edge of the window; overflow-hidden clips them there and at the top,
 * which also keeps the page free of sideways scrolling.
 * - xl and up: arcs rising from the bottom-right. Their width leaves room
 *   between them and the end of the headline, and they are always taller
 *   than the hero, so they meet its top edge (the header line) as in the mockup.
 * - Below xl: arcs hanging from the top-right, beside the headline. The
 *   headline's top padding is set per width range so the first line always
 *   clears them (measured from 320 to 1279 px). The extra padding at
 *   440-529 px and 640-779 px covers widths where the first line runs almost
 *   to the right edge.
 */
export function DiscoverHero() {
  return (
    <section aria-labelledby="discover-heading" className="relative isolate overflow-hidden">
      <HeroArcs className="pointer-events-none absolute right-0 bottom-0 -z-10 hidden h-auto w-[clamp(13.5rem,calc((100vw-50rem)*0.9),34.2rem)] xl:block 2xl:w-[clamp(13.5rem,calc((100vw-62rem)*0.9),36rem)]" />

      <div aria-hidden="true" className="pointer-events-none absolute top-0 right-0 -z-10 xl:hidden">
        <HeroArcs corner className="h-[4.95rem] w-auto sm:h-[5.85rem] lg:h-[14.625rem]" />
      </div>

      <div className="mx-auto w-full max-w-[90rem] px-4 pt-14 pb-2 min-[440px]:pt-24 min-[530px]:pt-16 min-[640px]:pt-28 min-[780px]:pt-[4.5rem] min-[1024px]:pt-6 min-[1280px]:pt-10 sm:px-6 lg:px-10 lg:pb-2">
        <h1
          id="discover-heading"
          className="max-w-[17ch] font-display text-[2.9rem] leading-[0.95] font-extrabold tracking-[-0.045em] text-ink sm:text-7xl 2xl:text-[5.5rem]"
        >
          Discover <span className="whitespace-nowrap">real-world</span> assets on Solana.
        </h1>
        <p className="mt-4 max-w-[50ch] text-lg leading-relaxed text-ink sm:mt-6 sm:text-xl">
          Explore tokenised stocks, ETFs and commodities. Understand the assets
          behind each token, compare products and make informed decisions.
        </p>
      </div>
    </section>
  );
}

/**
 * Layered arcs from the Gekko spiral: three circles whose centres step
 * towards one corner, pale lavender outside, brand green innermost. The default set
 * rises from the bottom-right (desktop). `corner` is a small set hanging
 * from the top-right, for phones and tablets: every circle stays inside its
 * box except at the top and right, so the only straight edges are the
 * window's own.
 */
function HeroArcs({ className, corner = false }: { className?: string; corner?: boolean }) {
  const [pale, mid, inner] = corner ? CORNER : BOTTOM;
  return (
    <svg
      viewBox={corner ? "0 0 200 110" : "0 0 520 380"}
      preserveAspectRatio={corner ? "xMaxYMin meet" : "xMaxYMax slice"}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <circle {...pale} fill="var(--color-lavender)" opacity="0.42" />
      <circle {...mid} fill="var(--color-lavender)" />
      <circle {...inner} fill="var(--color-brand)" />
    </svg>
  );
}

type Arc = { cx: number; cy: number; r: number };
const BOTTOM: readonly [Arc, Arc, Arc] = [
  { cx: 610, cy: 330, r: 480 },
  { cx: 575, cy: 520, r: 520 },
  { cx: 560, cy: 560, r: 355 },
];
const CORNER: readonly [Arc, Arc, Arc] = [
  { cx: 212, cy: -24, r: 128 },
  { cx: 222, cy: -34, r: 104 },
  { cx: 230, cy: -42, r: 74 },
];
