import { describe, expect, it } from "vitest";
import { getAssetSummaries } from "@/lib/catalogue";
import { NOT_AVAILABLE_YET } from "./buy-status";
import { PURCHASE_POLICY, type PurchasePolicy } from "./policy";
import { releaseNotice } from "./release-notice";

const policy = (enabled: boolean, productIds: string[]): PurchasePolicy => ({ ...PURCHASE_POLICY, release: { enabled, productIds } });

describe("releaseNotice", () => {
  it("says buying isn't available for every asset, as shipped", () => {
    for (const s of getAssetSummaries()) {
      expect(releaseNotice(s.products.map((p) => p.id)), s.asset.id).toMatchObject({ released: "none", title: NOT_AVAILABLE_YET });
    }
    expect(NOT_AVAILABLE_YET).toBe("Buying isn’t available in Gekko yet.");
  });

  it("needs both the switch and the product on the list", () => {
    expect(releaseNotice(["a", "b"], policy(false, ["a", "b"])).released).toBe("none");
    expect(releaseNotice(["a", "b"], policy(true, [])).released).toBe("none");
    expect(releaseNotice(["a", "b"], policy(true, ["c"])).released).toBe("none");
  });

  it("follows the switch product by product, without promising that the reader may buy", () => {
    const some = releaseNotice(["a", "b"], policy(true, ["a"]));
    expect(some).toMatchObject({ released: "some" });
    expect(some.title).toMatch(/1 of these 2/);
    const all = releaseNotice(["a", "b"], policy(true, ["a", "b"]));
    expect(all.released).toBe("all");
    expect(releaseNotice(["a"], policy(true, ["a"])).title).toMatch(/this product\.$/);
    for (const n of [some, all]) expect(n.detail).toMatch(/doesn’t mean you can buy/);
  });
});
