import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import type { ComparisonModel } from "@/lib/compare/model";
import { formatUtc } from "@/lib/format";

/** Where the comparison's data comes from right now, with CoinGecko attribution beside it. */
export function CompareStatusBanner({ model }: { model: ComparisonModel }) {
  let tone = "border-line bg-stone";
  let title: string;
  let body: string;

  switch (model.liveState) {
    case "loading":
      title = "Loading live CoinGecko data…";
      body = "Showing Gekko Studio’s own research until it arrives.";
      break;
    case "live":
      tone = "border-ink bg-ivory";
      title = "Live CoinGecko data";
      body = `Identity and market data fetched ${formatUtc(model.liveFetchedAt ?? "")}.`;
      break;
    case "stale":
      tone = "border-cherry bg-butter";
      title = "Stale CoinGecko data";
      body = `Showing the last successful result from ${formatUtc(model.liveFetchedAt ?? "")}. The latest refresh failed. ${model.liveFailure ?? ""}`;
      break;
    case "unavailable":
      tone = "border-cherry bg-butter";
      title = "Live CoinGecko data unavailable";
      body = `${model.liveFailure ?? ""} Showing Gekko Studio’s own research only.`;
      break;
    default:
      title = "Gekko Studio’s research only";
      body = "Live CoinGecko data is not enabled for this asset yet.";
  }

  const venueLine =
    model.venueState === "live" || model.venueState === "stale"
      ? ` Trading venues fetched ${formatUtc(model.venuesFetchedAt ?? "")}${model.venueState === "stale" ? " (stale)" : ""}.${model.venuesTruncated ? " Only the first 500 markets were read." : ""}`
      : model.venueState === "unavailable"
        ? " Trading venues could not be loaded."
        : "";

  return (
    <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div role="status" className={`rounded-2xl border-2 px-5 py-4 lg:max-w-3xl ${tone}`}>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          {body}
          {venueLine}
        </p>
      </div>
      {model.liveState === "not-integrated" ? null : (
        <CoinGeckoAttribution
          context="Product identity, market data and trading venues marked CoinGecko below."
          className="lg:max-w-xs lg:text-right"
        />
      )}
    </div>
  );
}
