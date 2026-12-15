import { releaseNotice } from "@/lib/trade/release-notice";

/**
 * Whether buying is open in Gekko for these products, from the release switch.
 * "banner" (default) is the butter banner at the top of Trade. "quiet" is the
 * neutral, compact version for asset pages, where the asset and its products
 * are the focus. Both show the same message.
 */
export function BuyingNotice({
  productIds,
  className,
  tone = "banner",
}: {
  productIds: readonly string[];
  className?: string;
  tone?: "banner" | "quiet";
}) {
  const notice = releaseNotice(productIds);
  const look =
    tone === "quiet"
      ? "rounded-xl border border-line bg-stone px-4 py-2.5 text-sm leading-snug text-ink-muted"
      : "rounded-2xl bg-butter px-4 py-3 text-sm leading-snug sm:px-5 sm:leading-relaxed";
  return (
    <p className={`${look} ${className ?? ""}`} data-buying={notice.released}>
      <strong className={tone === "quiet" ? "font-semibold text-ink" : "text-base"}>{notice.title}</strong> {notice.detail}
    </p>
  );
}
