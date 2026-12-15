/**
 * CoinGecko attribution using approved wording from the official guide
 * (https://brand.coingecko.com/resources/attribution-guide, PRODUCT_SPEC.md §8).
 * Place it next to the data it attributes. Does not imply endorsement.
 */
export function CoinGeckoAttribution({
  context,
  className,
}: {
  /** Optional plain-language note on what the attribution covers. */
  context?: string;
  className?: string;
}) {
  return (
    <p className={`text-xs leading-relaxed text-ink-muted ${className ?? ""}`}>
      {context ? <>{context} </> : null}
      <a
        href="https://www.coingecko.com"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-2 hover:text-brand-hover"
      >
        Source: CoinGecko
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </p>
  );
}

/** For /onchain data, which comes from GeckoTerminal (same guide). */
export function OnchainAttribution({ context, className }: { context?: string; className?: string }) {
  return (
    <p className={`text-xs leading-relaxed text-ink-muted ${className ?? ""}`}>
      {context ? <>{context} </> : null}
      <a
        href="https://www.geckoterminal.com"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-2 hover:text-brand-hover"
      >
        On-chain data provided by GeckoTerminal
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </p>
  );
}
