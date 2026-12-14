import { getRecordedProductsForAsset, getUnderlyingAssets } from "@/lib/catalogue";
import { getAssetCompareData } from "@/lib/catalogue/live.server";
import { buildComparison, type CompareAssetOption } from "@/lib/compare/model";
import { CompareView } from "./CompareView";

/** Server component: live CoinGecko data for the active asset. Render inside Suspense. */
export async function LiveCompare({
  options,
  assetId,
}: {
  options: readonly CompareAssetOption[];
  assetId: string;
}) {
  const asset = getUnderlyingAssets().find((a) => a.id === assetId);
  if (!asset) return <CompareView options={options} activeAssetId={assetId} model={null} />;
  const { live, venues } = await getAssetCompareData(asset.id);
  const model = buildComparison(asset, getRecordedProductsForAsset(asset.id), live, venues);
  return <CompareView options={options} activeAssetId={asset.id} model={model} />;
}
