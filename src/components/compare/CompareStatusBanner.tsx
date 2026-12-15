import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import type { ComparisonModel } from "@/lib/compare/model";
import { formatUtc } from "@/lib/format";

/** CoinGecko attribution, plus a message only when prices or markets are old, missing or incomplete. */
export function CompareStatusBanner({ model }: { model: ComparisonModel }) {
  const problems = [pricesProblem(model), marketsProblem(model)].filter((p) => p !== null);
  return (
    <div className="mt-3">
      {model.liveState === "not-integrated" ? null : <CoinGeckoAttribution context="Prices, market data and trading venues." />}
      {model.liveState === "loading" ? (
        <p role="status" className="mt-3 text-sm text-ink-muted">
          Loading prices…
        </p>
      ) : problems.length > 0 ? (
        <p role="status" className="mt-3 rounded-2xl bg-butter px-5 py-3 text-sm leading-relaxed lg:max-w-3xl">
          {problems.join(" ")}
        </p>
      ) : null}
    </div>
  );
}

function pricesProblem(model: ComparisonModel): string | null {
  switch (model.liveState) {
    case "stale":
      return `Prices couldn’t be refreshed just now. These are the last ones we received${model.liveFetchedAt ? `, from ${formatUtc(model.liveFetchedAt)}` : ""}.`;
    case "unavailable":
      return "Prices aren’t available right now. You can still compare what each product is and who can buy it.";
    case "not-integrated":
      return "Prices aren’t available for this asset yet.";
    default:
      return null;
  }
}

function marketsProblem(model: ComparisonModel): string | null {
  if (model.venueState === "unavailable") return model.liveState === "unavailable" ? null : "Trading venues couldn’t be loaded.";
  if (model.venueState === "stale") return `Trading venues couldn’t be refreshed just now${model.venuesFetchedAt ? `. They are from ${formatUtc(model.venuesFetchedAt)}` : ""}.`;
  return model.venuesTruncated ? "There are too many trading venues to show, so some are missing." : null;
}
