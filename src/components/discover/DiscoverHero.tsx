import { GekkoMark } from "@/components/brand/GekkoLogo";

/** Editorial hero for Discover. Headline and supporting copy are approved verbatim. */
export function DiscoverHero() {
  return (
    <section
      aria-labelledby="discover-heading"
      className="relative isolate overflow-hidden rounded-[2.25rem] bg-cherry px-6 pt-10 pb-12 text-ivory sm:px-10 lg:px-14 lg:pt-14 lg:pb-16 xl:grid xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-8 2xl:grid-cols-[minmax(0,1fr)_19rem]"
    >
      {/* Small corner shape on mobile and tablet, clear of the text */}
      <div
        aria-hidden="true"
        className="absolute -top-28 -right-28 -z-10 size-52 rounded-full bg-blush/90 xl:hidden"
      />

      <div>
        <h1
          id="discover-heading"
          className="max-w-[14ch] font-display text-[2.9rem] leading-[0.95] font-extrabold tracking-[-0.045em] sm:text-7xl 2xl:text-[5.5rem]"
        >
          Own a piece of what you believe in.
        </h1>
        <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-ivory/95 sm:text-xl">
          Explore tokenised real-world assets on Solana. Compare products,
          understand issuers and build your portfolio.
        </p>
      </div>

      {/* Layered composition in its own column on desktop, never behind text */}
      <div aria-hidden="true" className="relative hidden xl:block">
        <div className="absolute -top-28 -right-28 size-80 rounded-full bg-blush/90" />
        <div className="absolute right-0 -bottom-24 size-56 rounded-full bg-butter 2xl:size-64" />
        <GekkoMark className="absolute right-8 bottom-2 size-28 rotate-12 2xl:size-36" />
      </div>
    </section>
  );
}
