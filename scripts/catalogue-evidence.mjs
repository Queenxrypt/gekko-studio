#!/usr/bin/env node
/**
 * Catalogue evidence (PRODUCT_SPEC.md §9.2). Read-only.
 *
 * For each underlying asset in scope it records every Solana token CoinGecko
 * lists, reads each mint from Solana, and decides whether the product passes
 * the inclusion checks:
 *   1. CoinGecko lists its exact Solana address under the asset, with a named issuer.
 *   2. The address is an initialised token mint (SPL Token or Token-2022) with supply above zero.
 *   3. It is not in an excluded category (pre-IPO company tokens; leveraged or
 *      inverse ETFs). categoryScreen() checks every token against recorded,
 *      independent sources (CATEGORY_SOURCES_FILE). A name screen runs too, but
 *      only as a preliminary signal: no token passes on its name alone.
 *   4. The evidence is recorded (this script's output, committed under docs/research/).
 *
 * Usage (keys come from .env and are never printed):
 *   node --env-file=.env scripts/catalogue-evidence.mjs docs/research/catalogue-evidence-YYYY-MM-DD [category-sources.json]
 * Writes <prefix>.json and <prefix>.md.
 *
 * Calls GET /rwas/{id}?tokens=true once per asset (CoinGecko Analyst API) and
 * one getMultipleAccounts (jsonParsed) for all mints plus the Clock. No
 * transaction is built, signed or sent.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Initial catalogue scope: chosen as familiar, actively traded examples. Not
 * every qualifying asset. Every token of these assets still goes through the
 * category screen individually.
 */
export const ASSETS_IN_SCOPE = [
  "amd",
  "alphabet-class-a",
  "amazon",
  "apple",
  "broadcom",
  "circle-internet-group",
  "coinbase",
  "meta-platforms",
  "microsoft",
  "microstrategy",
  "nvidia",
  "palantir-technologies",
  "tesla",
  "spdr-s-p-500-etf-trust",
  "invesco-qqq-etf",
  "spdr-gold-shares",
  "gold",
];

export const TOKEN_PROGRAMS = {
  TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: "SPL Token",
  TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: "Token-2022",
};

/**
 * Future research candidates, from a read-only sweep of all CoinGecko RWAs on
 * 13 December 2026 (not re-run by this script). They have not completed the
 * checks, so they are neither included nor ineligible.
 */
export const CANDIDATE_NOTE =
  "Future research candidates: on 13 December 2026 CoinGecko listed 786 underlying assets with at least one Solana token. The other 769 (535 with one Solana token, 234 with several) have not completed these checks. They are candidates for future research, not ineligible.";

export const CATEGORY_SOURCES_FILE = "docs/research/category-sources-2026-12-13.json";

/** CoinGecko asset types the screen can classify, and the classification each needs. */
const CLASSIFICATION_FOR_TYPE = {
  stock: "listed-company-stock",
  etf: "unleveraged-etf",
  commodity: "commodity",
};

/**
 * Preliminary name screen: words that may indicate an excluded category. A hit
 * leaves the token unresolved for research; no hit proves nothing on its own.
 */
const NAME_FLAGS = /\b(\d+(?:\.\d+)?x|leveraged?|inverse|short|bull|bear|ultra(?:pro)?|daily|pre-?ipo|private|unlisted)\b/gi;

const contains = (text, keyword) => text.toLowerCase().includes(keyword.toLowerCase());

/**
 * Inclusion check 3 for one token. Returns the asset type, token name, name
 * screen, classification, sources used, result and reason:
 * - "pass": the token's underlying has a recorded, independent source showing
 *   it is a listed company stock (so not pre-IPO), an ETF whose sponsor states
 *   a non-leveraged, non-inverse objective, or a physical commodity; the token
 *   name identifies that underlying (or a product-level source does); and the
 *   name screen found nothing.
 * - "excluded": a recorded source places it in an excluded category.
 * - "unresolved": anything else. Unresolved tokens are not included.
 */
export function categoryScreen(asset, token, sources) {
  const flaggedTerms = [...new Set((token.name.match(NAME_FLAGS) ?? []).map((t) => t.toLowerCase()))];
  const record = sources.assets?.[asset.rwaId] ?? null;
  const product = sources.products?.[token.tokenId] ?? null;
  const keywords = record?.nameKeywords ?? [];
  const refersToAsset = keywords.some((k) => contains(token.name, k));
  const base = {
    assetType: asset.assetType,
    tokenName: token.name,
    nameScreen: { preliminary: true, flaggedTerms, refersToAsset },
    classification: record?.classification ?? null,
    sources: [],
  };
  const done = (result, reason) => ({ ...base, result, reason });
  const cite = (id) => {
    if (sources.sources?.[id]) base.sources.push(id);
    return sources.sources?.[id] ?? null;
  };

  const expected = CLASSIFICATION_FOR_TYPE[asset.assetType];
  if (!expected) return done("unresolved", `CoinGecko asset type "${asset.assetType}" is not one the screen can classify. Needs research.`);
  if (!record) return done("unresolved", "No supporting source is recorded for the underlying asset. Needs research.");
  if (record.classification !== expected) {
    return done("unresolved", `Recorded classification "${record.classification}" does not match CoinGecko asset type "${asset.assetType}". Needs research.`);
  }

  let basis;
  if (expected === "listed-company-stock") {
    const l = record.listing;
    if (!l || !cite(l.source) || l.etfFlag !== "N" || l.testIssue !== "N") {
      return done("unresolved", "No usable listing source shows the underlying company's stock is listed. Needs research.");
    }
    basis = `Underlying is ${l.securityName} (${l.ticker}), listed on ${l.exchange} per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply.`;
  } else if (expected === "unleveraged-etf") {
    const l = record.listing;
    const objective = record.fundObjective;
    if (!l || !cite(l.source) || l.etfFlag !== "Y" || l.testIssue !== "N") {
      return done("unresolved", "No usable listing source shows the underlying is a listed ETF. Needs research.");
    }
    const objectiveSource = objective ? cite(objective.source) : null;
    if (objective?.leveragedOrInverse === true) return done("excluded", "The fund sponsor describes a leveraged or inverse objective.");
    if (!objectiveSource || objective.leveragedOrInverse !== false) {
      return done("unresolved", "The fund's objective has not been checked against the sponsor's own description. Needs research.");
    }
    basis = `Underlying is ${l.securityName} (${l.ticker}), an ETF listed on ${l.exchange} per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "${objectiveSource.quote}". No leveraged or inverse objective.`;
  } else {
    // A commodity token passes only on its own issuer source: the asset type alone is not enough.
    const productSource = product?.classification === "physical-gold" ? cite(product.source) : null;
    if (!productSource) {
      return done("unresolved", product?.unresolved ?? "No issuer source shows this token represents physical gold. Needs research.");
    }
    for (const id of product.alsoSources ?? []) cite(id);
    basis = `${productSource.title} states: "${productSource.quote}" (${product.unit} per token). Physical gold is neither a company token nor an ETF, so neither excluded category applies.`;
  }

  if (!refersToAsset) {
    const productSource = product?.tracks ? cite(product.source) : null;
    if (!productSource) {
      return done("unresolved", "The token name does not identify its underlying, and no product-level source has been recorded. Needs research.");
    }
    basis += ` The token name does not identify the underlying; the issuer states: "${productSource.quote}"`;
  }
  if (flaggedTerms.length > 0) {
    return done("unresolved", `Name contains ${flaggedTerms.map((t) => `"${t}"`).join(", ")}, which may indicate an excluded category. Needs research.`);
  }
  return done("pass", `${basis} Name screen (preliminary only): no excluded-category terms.`);
}

const CLOCK_SYSVAR = "SysvarC1ock11111111111111111111111111111111";
const COINGECKO_BASE = "https://pro-api.coingecko.com/api/v3";

/** Reasons a token fails the recorded checks; empty means it is included. */
export function exclusionReasons(token) {
  // Onchain and issuer checks (1 and 2). The category check (3) is added by
  // categoryScreen() and applied in applyChecks().
  const reasons = [];
  if (!token.issuerId || !token.issuerName) reasons.push("CoinGecko returned no issuer.");
  const o = token.onchain;
  if (!o || !o.exists) {
    reasons.push("Mint account not found onchain.");
    return reasons;
  }
  if (!TOKEN_PROGRAMS[o.programId]) reasons.push("Account is not owned by a token program.");
  if (o.accountType !== "mint") reasons.push("Account is not a token mint.");
  if (!o.initialized) reasons.push("Mint is not initialised.");
  if (!o.supplyNonZero) reasons.push("Supply is 0.");
  return reasons;
}

/** Onchain facts from one jsonParsed account (null when the account does not exist). */
export function onchainFacts(account) {
  if (!account) return { exists: false };
  const parsed = account.data?.parsed ?? {};
  const info = parsed.info ?? {};
  const extensions = Array.isArray(info.extensions) ? info.extensions : [];
  const scaled = extensions.find((e) => e.extension === "scaledUiAmountConfig")?.state;
  return {
    exists: true,
    programId: account.owner,
    program: TOKEN_PROGRAMS[account.owner] ?? account.owner,
    accountType: parsed.type ?? null,
    decimals: info.decimals ?? null,
    initialized: info.isInitialized === true,
    supplyNonZero: typeof info.supply === "string" && info.supply !== "0",
    mintAuthority: info.mintAuthority ?? null,
    freezeAuthority: info.freezeAuthority ?? null,
    extensions: extensions.map((e) => e.extension),
    defaultAccountState: extensions.find((e) => e.extension === "defaultAccountState")?.state?.accountState ?? null,
    scaledUi: scaled
      ? {
          multiplier: scaled.multiplier,
          newMultiplier: scaled.newMultiplier,
          newMultiplierEffectiveTimestamp: scaled.newMultiplierEffectiveTimestamp,
        }
      : null,
  };
}

const CATEGORY = { stock: "Stocks", etf: "ETFs", commodity: "Commodities" };

/** Human-readable evidence document. */
export function renderMarkdown(evidence) {
  const date = evidence.checkedAt.slice(0, 10);
  const lines = [
    "# Gekko Studio catalogue evidence",
    "",
    `Checked ${evidence.checkedAt.replace("T", " ").slice(0, 16)} UTC by \`scripts/catalogue-evidence.mjs\`. Read-only: no wallet, transaction or purchase was involved.`,
    "",
    "## Sources",
    "",
    `- CoinGecko: ${evidence.sources.coingecko}. Gives the Solana address, CoinGecko token ID, issuer and network count.`,
    `- Solana: ${evidence.sources.solana}, slot ${evidence.sources.slot}. Gives existence, token program, decimals, supply (zero or not), authorities and extensions.`,
    "",
    "## What this evidence shows, and what it does not",
    "",
    "It shows that CoinGecko lists the token under this underlying asset with this exact Solana address and a named issuer, and that the address is an initialised Solana token mint with supply above zero.",
    "",
    "It does not show that the issuer controls the token, legal rights, asset backing, redemption, issuer terms or anyone's eligibility to buy. Market data played no part in inclusion.",
    "",
    "## Scope",
    "",
    "These assets are the initial catalogue scope, chosen as familiar, actively traded examples. They are not every qualifying asset.",
    "",
    "## Category check (inclusion check 3)",
    "",
    "Excluded categories: pre-IPO company tokens; leveraged or inverse ETFs. Every token is screened individually against recorded, independent sources (`" +
      (evidence.categorySourcesFile ?? "category sources file") +
      "`). A token passes only when a source shows its underlying is a listed company stock, an ETF whose sponsor states a non-leveraged, non-inverse objective, or a physical commodity, and the token name (or a product-level source) identifies that underlying. The name screen is preliminary: no token passes on the absence of words such as \"2x\" or \"pre-IPO\" alone. Anything not shown is left unresolved and is not included.",
    "",
    ...(evidence.categorySources ? renderSources(evidence.categorySources) : []),
    ...(evidence.candidateNote ? [evidence.candidateNote, ""] : []),
  ];
  let total = 0;
  let included = 0;
  for (const type of ["stock", "etf", "commodity"]) {
    const assets = evidence.assets.filter((a) => a.assetType === type).sort((x, y) => x.name.localeCompare(y.name));
    if (assets.length === 0) continue;
    lines.push(`## ${CATEGORY[type]}`, "");
    for (const a of assets) {
      const ok = a.tokens.filter((t) => t.included);
      const issuers = new Set(ok.map((t) => t.issuerId)).size;
      lines.push(
        `### ${a.name}`,
        "",
        `CoinGecko RWA ID \`${a.rwaId}\` · ${ok.length} included product${ok.length === 1 ? "" : "s"} from ${issuers} issuer${issuers === 1 ? "" : "s"}`,
        "",
      );
      for (const t of a.tokens) {
        total += 1;
        if (t.included) included += 1;
        const o = t.onchain;
        lines.push(`#### ${t.name} (${t.symbol.toUpperCase()})${t.included ? "" : " (EXCLUDED)"}`, "", "| Field | Value |", "|---|---|");
        lines.push(
          `| Issuer (CoinGecko) | ${t.issuerName} (\`${t.issuerId}\`) |`,
          `| CoinGecko token ID | \`${t.tokenId}\` |`,
          `| Solana mint | \`${t.mint}\` |`,
          `| Networks CoinGecko tracks | ${t.networkCount} |`,
        );
        if (o.exists) {
          lines.push(
            `| Onchain | ${o.accountType}, ${o.initialized ? "initialised" : "NOT initialised"}, supply ${o.supplyNonZero ? "above zero" : "ZERO"} |`,
            `| Token program | ${o.program} (\`${o.programId}\`) |`,
            `| Decimals | ${o.decimals} |`,
            `| Mint authority | ${o.mintAuthority ? `\`${o.mintAuthority}\`` : "None"} |`,
            `| Freeze authority | ${o.freezeAuthority ? `\`${o.freezeAuthority}\`` : "None"} |`,
            `| Extensions | ${o.extensions.length ? o.extensions.join(", ") : "None"} |`,
          );
          if (o.defaultAccountState) lines.push(`| Default account state | ${o.defaultAccountState} |`);
          if (o.scaledUi) {
            lines.push(
              `| Scaled UI multiplier | ${o.scaledUi.multiplier} (new ${o.scaledUi.newMultiplier} from unix ${o.scaledUi.newMultiplierEffectiveTimestamp}) |`,
            );
          }
        } else {
          lines.push("| Onchain | NOT FOUND |");
        }
        const c = t.category;
        if (c) {
          lines.push(
            `| CoinGecko asset type | ${c.assetType} |`,
            `| Name screen (preliminary) | ${c.nameScreen.flaggedTerms.length ? `Flagged: ${c.nameScreen.flaggedTerms.join(", ")}` : "No flagged terms"}; name ${c.nameScreen.refersToAsset ? "identifies" : "does not identify"} the underlying |`,
            `| Category check | ${c.result.toUpperCase()}: ${c.reason.replaceAll("|", "\\|")} |`,
            `| Category sources | ${c.sources.length ? c.sources.map((s) => `\`${s}\``).join(", ") : "None"} |`,
          );
        }
        lines.push(
          `| Source and date | CoinGecko /rwas/${a.rwaId}?tokens=true and Solana slot ${evidence.sources.slot}, ${date} |`,
          `| Status | ${t.included ? "Included" : `Not included: ${t.exclusionReasons.join(" ")}`} |`,
          "",
        );
      }
    }
  }
  lines.push("## Totals", "", `${evidence.assets.length} assets, ${total} Solana tokens checked, ${included} included, ${total - included} not included.`, "");
  return lines.join("\n");
}

function renderSources(categorySources) {
  const lines = ["### Category sources", ""];
  for (const [id, s] of Object.entries(categorySources.sources ?? {})) {
    const where = s.url ?? (s.urls ?? []).join(", ");
    lines.push(`- \`${id}\`: ${s.title}. ${where}. Retrieved ${s.retrievedOn}.${s.fileCreationTime ? ` ${s.fileCreationTime}.` : ""}${s.quote ? ` Quote: "${s.quote}"` : ""}`);
  }
  lines.push("");
  return lines;
}

async function fetchRwa(id, key) {
  const response = await fetch(`${COINGECKO_BASE}/rwas/${id}?tokens=true`, {
    headers: { accept: "application/json", "x-cg-pro-api-key": key },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`CoinGecko /rwas/${id} responded ${response.status}`);
  return response.json();
}

/** Runs every inclusion check on one token and records the outcome on it. */
export function applyChecks(asset, token, categorySources) {
  token.category = categoryScreen(asset, token, categorySources);
  token.exclusionReasons = exclusionReasons(token);
  if (token.category.result !== "pass") token.exclusionReasons.push(`Category check ${token.category.result}: ${token.category.reason}`);
  token.included = token.exclusionReasons.length === 0;
  return token;
}

async function main(prefix, categorySourcesFile = CATEGORY_SOURCES_FILE) {
  const categorySources = JSON.parse(readFileSync(categorySourcesFile, "utf8"));
  const key = process.env.COINGECKO_API_KEY?.trim();
  const rpc = process.env.SOLANA_RPC_URL?.trim();
  if (!key || !rpc?.startsWith("https://")) {
    throw new Error("COINGECKO_API_KEY and an https SOLANA_RPC_URL must be set (use --env-file=.env).");
  }
  const checkedAt = new Date().toISOString();
  const assets = [];
  for (const id of ASSETS_IN_SCOPE) {
    const body = await fetchRwa(id, key);
    assets.push({
      rwaId: body.id,
      name: body.name,
      symbol: body.symbol,
      assetType: body.asset_type,
      tokens: (body.tokens ?? [])
        .filter((t) => typeof t.platforms?.solana === "string" && t.platforms.solana !== "")
        .map((t) => ({
          tokenId: t.id,
          symbol: t.symbol,
          name: t.name,
          issuerId: t.issuer_details?.id ?? null,
          issuerName: t.issuer_details?.name ?? null,
          mint: t.platforms.solana,
          networkCount: Object.keys(t.platforms).length,
        })),
    });
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  const tokens = assets.flatMap((a) => a.tokens);
  if (tokens.length + 1 > 100) throw new Error("More than 99 mints: split the getMultipleAccounts call.");
  const response = await fetch(rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getMultipleAccounts",
      params: [[...tokens.map((t) => t.mint), CLOCK_SYSVAR], { encoding: "jsonParsed", commitment: "confirmed" }],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const rpcBody = await response.json();
  if (!response.ok || rpcBody.error) throw new Error(`Solana RPC failed (status ${response.status})`);
  const values = rpcBody.result.value;
  tokens.forEach((t, i) => {
    t.onchain = onchainFacts(values[i]);
  });
  for (const a of assets) for (const t of a.tokens) applyChecks(a, t, categorySources);
  const evidence = {
    checkedAt,
    sources: {
      coingecko: "GET https://pro-api.coingecko.com/api/v3/rwas/{id}?tokens=true (Analyst API)",
      solana: "Solana mainnet RPC getMultipleAccounts (jsonParsed, commitment confirmed) with the Clock sysvar",
      slot: rpcBody.result.context.slot,
      clockUnixTimestamp: values.at(-1)?.data?.parsed?.info?.unixTimestamp ?? null,
    },
    candidateNote: CANDIDATE_NOTE,
    categorySourcesFile,
    categorySources,
    assets,
  };
  writeFileSync(`${prefix}.json`, `${JSON.stringify(evidence, null, 2)}\n`);
  writeFileSync(`${prefix}.md`, renderMarkdown(evidence));
  const included = tokens.filter((t) => t.included).length;
  console.log(`Checked ${assets.length} assets, ${tokens.length} Solana tokens, ${included} included, slot ${evidence.sources.slot}.`);
  for (const t of tokens.filter((x) => !x.included)) console.log(`Not included ${t.tokenId}: ${t.exclusionReasons.join(" ")}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const prefix = process.argv[2];
  if (!prefix) {
    console.error("Usage: node --env-file=.env scripts/catalogue-evidence.mjs <output-prefix>");
    process.exit(2);
  }
  main(prefix, process.argv[3]).catch((error) => {
    console.error(error instanceof Error ? error.message : "Failed");
    process.exit(1);
  });
}
