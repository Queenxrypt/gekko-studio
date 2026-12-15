import { describe, expect, it } from "vitest";
import { getProductAssetId, getRecordedProductsForAsset } from "@/lib/catalogue";
import { UNDERLYING_ASSETS } from "@/lib/catalogue/catalogue";
import {
  addToCompare,
  compareIdsForAsset,
  EMPTY_SELECTION,
  removeFromSelection,
  type Selection,
} from "@/lib/selection/selection";
import { buildComparison, pickedInCatalogueOrder } from "./model";

// Regression: Compare's table columns must follow the product buttons' fixed catalogue
// order, not the order products were added (which the stored selection keeps).

function modelFor(assetId: string) {
  const asset = UNDERLYING_ASSETS.find((a) => a.id === assetId);
  if (!asset) throw new Error(`no asset ${assetId}`);
  return buildComparison(asset, getRecordedProductsForAsset(assetId), null, null);
}

function add(selection: Selection, ...ids: string[]): Selection {
  return ids.reduce((s, id) => {
    const { selection: next, outcome } = addToCompare(s, id, getProductAssetId);
    expect(outcome).toBe("added");
    return next;
  }, selection);
}

/** Symbols of the table columns for an asset, as ComparisonTable picks them. */
function columns(selection: Selection, assetId: string): string[] {
  const model = modelFor(assetId);
  return pickedInCatalogueOrder(model.products, compareIdsForAsset(selection, assetId, getProductAssetId)).map((p) => p.symbol);
}

/** Symbols of the product buttons, in their fixed order (listed products). */
function buttons(assetId: string): string[] {
  return modelFor(assetId).products.filter((p) => p.listed).map((p) => p.symbol);
}

const AMDX = "amd-xstocks-amdx";
const AMDON = "amd-ondo-amdon";
const AMD_BACKPACK = "amd-backpack-amd";

describe("Compare column order", () => {
  it("lists the AMD buttons in catalogue order (the reference order)", () => {
    expect(buttons("amd")).toEqual(["AMDx", "AMDon", "AMD"]);
  });

  it("shows AMDx before AMDon when AMDon was picked first", () => {
    const s = add(EMPTY_SELECTION, AMDON, AMDX);
    expect(compareIdsForAsset(s, "amd", getProductAssetId)).toEqual([AMDON, AMDX]); // storage keeps pick order
    expect(columns(s, "amd")).toEqual(["AMDx", "AMDon"]);
  });

  it("gives the same order when AMDx was picked first", () => {
    expect(columns(add(EMPTY_SELECTION, AMDX, AMDON), "amd")).toEqual(["AMDx", "AMDon"]);
  });

  it("shows all three AMD products in catalogue order, whatever the pick order", () => {
    const orders = [
      [AMD_BACKPACK, AMDX, AMDON],
      [AMDON, AMD_BACKPACK, AMDX],
      [AMDX, AMDON, AMD_BACKPACK],
    ];
    for (const ids of orders) {
      expect(columns(add(EMPTY_SELECTION, ...ids), "amd")).toEqual(["AMDx", "AMDon", "AMD"]);
    }
  });

  it("keeps the order after removing and re-adding a product", () => {
    let s = add(EMPTY_SELECTION, AMDX, AMDON, AMD_BACKPACK);
    s = removeFromSelection(s, "compare", AMDX);
    expect(columns(s, "amd")).toEqual(["AMDon", "AMD"]);
    s = add(s, AMDX); // now last in storage
    expect(compareIdsForAsset(s, "amd", getProductAssetId).at(-1)).toBe(AMDX);
    expect(columns(s, "amd")).toEqual(["AMDx", "AMDon", "AMD"]);
  });

  it("keeps each asset's picks and catalogue order when switching assets", () => {
    const goldOrder = buttons("gold");
    const [g1, g2] = [goldOrder[0], goldOrder[2]];
    const goldIds = modelFor("gold").products.filter((p) => p.symbol === g1 || p.symbol === g2).map((p) => p.id);
    // Interleave picks across assets, each asset's in reverse catalogue order.
    const s = add(EMPTY_SELECTION, AMDON, goldIds[1], AMDX, goldIds[0]);
    expect(columns(s, "amd")).toEqual(["AMDx", "AMDon"]);
    expect(columns(s, "gold")).toEqual([g1, g2]);
    // Switching back and forth reads the same stored selection, so nothing changes.
    expect(columns(s, "amd")).toEqual(["AMDx", "AMDon"]);
    expect(compareIdsForAsset(s, "gold", getProductAssetId)).toEqual([goldIds[1], goldIds[0]]);
  });

  it("drops IDs that are not in the asset's model", () => {
    const model = modelFor("amd");
    expect(pickedInCatalogueOrder(model.products, ["gold-paxos-paxg", AMDON, "no-such-id"]).map((p) => p.symbol)).toEqual(["AMDon"]);
  });
});
