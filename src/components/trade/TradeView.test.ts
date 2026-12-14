import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "@/lib/catalogue/catalogue";
import { isListed } from "@/lib/catalogue/status";
import { TradeView } from "./TradeView";

/** First render of a direct product link, before any live data arrives. */
function render(id: string): string {
  const product = TOKENISED_PRODUCTS.find((p) => p.id === id)!;
  const asset = UNDERLYING_ASSETS.find((a) => a.id === product.assetId)!;
  return renderToStaticMarkup(
    createElement(TradeView, { product, asset, initial: { coingecko: { state: "loading" }, solanaMarket: { state: "unavailable", reason: "not-requested" }, tokenState: null, tokenStateError: null } }),
  );
}

describe("direct product pages", () => {
  it("say that Securitize products need an approved wallet, with the issuer's page", () => {
    for (const p of TOKENISED_PRODUCTS.filter((x) => x.issuer === "Securitize")) {
      const html = render(p.id);
      expect(html, p.id).toContain("Only wallets approved by the issuer can hold it.");
      expect(html, p.id).toContain('href="https://securitize.io/investments/stocks"');
    }
  });

  it("say that VNXAU is not offered to the public, with the issuer's page", () => {
    const html = render("gold-vnx-vnxau");
    expect(html).toContain("does not offer VNXAU to the public");
    expect(html).toContain('href="https://vnx.li/vnxau/"');
  });

  it("keep restrictions on the page when Discover doesn't list the product, and link to Discover when it does", () => {
    for (const p of TOKENISED_PRODUCTS) {
      const html = render(p.id);
      expect(html.includes("Everything the issuer can do to this token"), p.id).toBe(!isListed(p));
      expect(html.includes(`href="/discover/${p.assetId}"`), p.id).toBe(isListed(p));
      expect(html, p.id).toContain("Restrictions, risks and redeeming");
      expect(html, p.id).not.toContain("Review order");
    }
  });
});
