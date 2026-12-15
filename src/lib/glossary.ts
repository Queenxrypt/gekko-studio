/**
 * Short, plain-language definitions for people new to crypto
 * (PRODUCT_SPEC.md §7). General explanations only: nothing here describes
 * the rights, backing or safety of a particular product.
 */
export const GLOSSARY = {
  "underlying-asset": {
    term: "Underlying asset",
    definition: "The real thing a token tracks, such as a company’s share, an ETF or gold. It has its own market and its own price.",
  },
  "tokenised-product": {
    term: "Tokenised product",
    definition:
      "A digital token designed to track something else, such as a share or gold. It is not the asset itself. What you get depends on the issuer’s terms.",
  },
  issuer: {
    term: "Issuer",
    definition: "The company that creates a token and sets its terms. Different issuers can offer tokens that track the same asset.",
  },
  wallet: {
    term: "Wallet",
    definition: "An app that lets you view and use your tokens. Never share its seed phrase (secret recovery words) with anyone.",
  },
  network: {
    term: "Network",
    definition: "The shared system that records who holds which tokens. Every product listed here is on a network called Solana.",
  },
  mint: {
    term: "Token address (mint)",
    definition: "A token’s unique ID on Solana. Names can be copied, so compare the full address to know which token it is.",
  },
  liquidity: {
    term: "Liquidity",
    definition: "How easily a token can be bought or sold without moving its price much. Low liquidity can mean a worse price.",
  },
  "market-cap": {
    term: "Market cap",
    definition: "The price of one token multiplied by the number in circulation. It shows size, not quality or safety.",
  },
  swap: {
    term: "Swap",
    definition: "Exchanging one token for another, for example USDC (a token designed to track the US dollar) for a tokenised product.",
  },
  slippage: {
    term: "Slippage",
    definition: "The difference between the price you expect and the price you get, because prices can move before a swap completes.",
  },
} as const satisfies Record<string, { term: string; definition: string }>;
