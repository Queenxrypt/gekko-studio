import { describe, expect, it } from "vitest";
import { computePlan } from "./allocation";
import { compareScenarios, groupKeysInOrder, groupPlan, largestGroups, type ProductFacts } from "./breakdown";

// Synthetic products across two assets, three issuers and two categories, so
// the grouping is tested without relying on the real catalogue.
const facts = new Map<string, ProductFacts>(
  [
    { productId: "m1", symbol: "MTLx", issuer: "Issuer One", assetId: "metal", assetName: "Test Metal", categoryId: "commodities", categoryLabel: "Commodities" },
    { productId: "m2", symbol: "MTLy", issuer: "Issuer Two", assetId: "metal", assetName: "Test Metal", categoryId: "commodities", categoryLabel: "Commodities" },
    { productId: "f1", symbol: "FNDx", issuer: "Issuer One", assetId: "fund", assetName: "Test Fund", categoryId: "etfs", categoryLabel: "ETFs" },
    { productId: "f2", symbol: "FNDz", issuer: "Issuer Three", assetId: "fund", assetName: "Test Fund", categoryId: "etfs", categoryLabel: "ETFs" },
  ].map((f) => [f.productId, f]),
);

const planA = computePlan(
  [
    { productId: "m1", bp: 4000 },
    { productId: "m2", bp: 2000 },
    { productId: "f1", bp: 3000 },
  ],
  BigInt(100_000),
);

describe("groupPlan", () => {
  it("keeps one row per product with issuer and underlying asset", () => {
    const groups = groupPlan(planA, "product", facts);
    expect(groups.map((g) => [g.label, g.detail, g.bp, g.cents])).toEqual([
      ["MTLx", "Issuer One · Test Metal", 4000, BigInt(40_000)],
      ["MTLy", "Issuer Two · Test Metal", 2000, BigInt(20_000)],
      ["FNDx", "Issuer One · Test Fund", 3000, BigInt(30_000)],
    ]);
  });

  it("sums by underlying asset, issuer and category, in the order first added", () => {
    expect(groupPlan(planA, "asset", facts).map((g) => [g.label, g.bp, g.cents])).toEqual([
      ["Test Metal", 6000, BigInt(60_000)],
      ["Test Fund", 3000, BigInt(30_000)],
    ]);
    expect(groupPlan(planA, "issuer", facts).map((g) => [g.label, g.bp, g.productIds])).toEqual([
      ["Issuer One", 7000, ["m1", "f1"]],
      ["Issuer Two", 2000, ["m2"]],
    ]);
    expect(groupPlan(planA, "category", facts).map((g) => [g.label, g.bp])).toEqual([
      ["Commodities", 6000],
      ["ETFs", 3000],
    ]);
  });

  it("group totals equal the plan's allocated total", () => {
    for (const dim of ["product", "asset", "issuer", "category"] as const) {
      const groups = groupPlan(planA, dim, facts);
      expect(groups.reduce((s, g) => s + g.bp, 0)).toBe(planA.totalBp);
      expect(groups.reduce((s, g) => s + (g.cents ?? BigInt(0)), BigInt(0))).toBe(planA.allocatedCents);
    }
  });

  it("skips products without catalogue facts instead of guessing", () => {
    const plan = computePlan([{ productId: "unknown", bp: 10_000 }], BigInt(100));
    expect(groupPlan(plan, "issuer", facts)).toEqual([]);
  });

  it("has no amounts when the plan has none", () => {
    const plan = computePlan([{ productId: "m1", bp: 10_000 }], null);
    expect(groupPlan(plan, "asset", facts)[0].cents).toBeNull();
  });
});

describe("largestGroups", () => {
  it("returns every group tied at the largest share", () => {
    const plan = computePlan(
      [
        { productId: "m1", bp: 5000 },
        { productId: "f2", bp: 5000 },
      ],
      BigInt(100),
    );
    expect(largestGroups(groupPlan(plan, "issuer", facts)).map((g) => g.label)).toEqual(["Issuer One", "Issuer Three"]);
    expect(largestGroups(groupPlan(plan, "category", facts)).map((g) => g.label)).toEqual(["Commodities", "ETFs"]);
  });

  it("is empty when nothing is allocated", () => {
    const plan = computePlan([{ productId: "m1", bp: 0 }], BigInt(100));
    expect(largestGroups(groupPlan(plan, "asset", facts))).toEqual([]);
  });
});

describe("compareScenarios", () => {
  // Scenario B has a different set of products: m2 left out, f2 added.
  const planB = computePlan(
    [
      { productId: "m1", bp: 2000 },
      { productId: "f1", bp: 3000 },
      { productId: "f2", bp: 5000 },
    ],
    BigInt(100_000),
  );

  it("lines up products present in either scenario and marks missing ones as not included", () => {
    const rows = compareScenarios(planA, planB, "product", facts);
    expect(rows.map((r) => [r.label, r.a?.bp ?? null, r.b?.bp ?? null, r.deltaBp])).toEqual([
      ["MTLx", 4000, 2000, -2000],
      ["MTLy", 2000, null, -2000],
      ["FNDx", 3000, 3000, 0],
      ["FNDz", null, 5000, 5000],
    ]);
  });

  it("shows how asset and issuer concentration change", () => {
    expect(compareScenarios(planA, planB, "asset", facts).map((r) => [r.label, r.a?.bp, r.b?.bp, r.deltaBp])).toEqual([
      ["Test Metal", 6000, 2000, -4000],
      ["Test Fund", 3000, 8000, 5000],
    ]);
    expect(compareScenarios(planA, planB, "issuer", facts).map((r) => [r.label, r.deltaBp])).toEqual([
      ["Issuer One", -2000],
      ["Issuer Two", -2000],
      ["Issuer Three", 5000],
    ]);
  });

  it("keeps amounts for both scenarios", () => {
    const row = compareScenarios(planA, planB, "asset", facts)[1];
    expect(row.a?.cents).toBe(BigInt(30_000));
    expect(row.b?.cents).toBe(BigInt(80_000));
  });

  it("distinguishes 'included at 0%' from 'not in this scenario'", () => {
    const zero = computePlan([{ productId: "m2", bp: 0 }], BigInt(100));
    const rows = compareScenarios(zero, computePlan([], BigInt(100)), "product", facts);
    expect(rows[0].a).toEqual({ bp: 0, cents: BigInt(0) });
    expect(rows[0].b).toBeNull();
  });
});

describe("groupKeysInOrder", () => {
  const studio = ["f2", "m1", "m2", "f1", "unknown"];

  it("orders groups by when their first product was added to Studio", () => {
    expect(groupKeysInOrder(studio, "product", facts)).toEqual(["f2", "m1", "m2", "f1"]);
    expect(groupKeysInOrder(studio, "asset", facts)).toEqual(["fund", "metal"]);
    expect(groupKeysInOrder(studio, "issuer", facts)).toEqual(["Issuer Three", "Issuer One", "Issuer Two"]);
  });

  it("does not depend on a scenario's shares, so slots stay stable between scenarios", () => {
    const withoutM1 = groupKeysInOrder(studio, "product", facts);
    expect(withoutM1.indexOf("m2")).toBe(2);
  });
});
