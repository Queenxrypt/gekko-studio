import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import type { FlowState } from "@/lib/trade/flow";
import { parseJupiterOrder } from "@/lib/trade/jupiter";
import { JUP_QUOTE_SOL_AAPLX, RPC_AAPLX_WITH_CLOCK } from "@/lib/trade/test-fixtures";
import { parseTokenState } from "@/lib/trade/token-state";
import { INPUT_TOKENS } from "@/lib/trade/tokens";
import { OrderReview } from "./OrderReview";

// Test fixtures only: a quote body with a placeholder transaction, never a real signable order.
const product = TOKENISED_PRODUCTS.find((p) => p.id === "apple-xstocks-aaplx")!;
const order = { ...parseJupiterOrder(JUP_QUOTE_SOL_AAPLX), transaction: "AQID", signatureFeeLamports: 5000, prioritizationFeeLamports: 100000, rentFeeLamports: 2039280 };
const tokenState = parseTokenState(product.mint, RPC_AAPLX_WITH_CLOCK, "2026-12-10T12:00:00Z");
const SIG = "5".repeat(88);

function render(flow: FlowState, expiresInSeconds = 20) {
  return renderToStaticMarkup(
    createElement(OrderReview, {
      flow,
      product,
      input: INPUT_TOKENS.sol,
      tokenState,
      walletAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      expiresInSeconds,
      onApprove: () => {},
      onCancel: () => {},
      onStartOver: () => {},
    }),
  );
}

describe("OrderReview", () => {
  it("shows the complete review with scaled amounts, fees, route and irreversibility before any signature", () => {
    const html = render({ step: "review", order, receivedAtMs: 0, inputKey: "k", warnings: ["The issuer can pause all transfers of the token."] });
    expect(html).toContain("Review before signing");
    expect(html).toContain("0.1 SOL");
    expect(html).toContain("0.0174615 AAPLx"); // raw 1739536 x active multiplier, 8 decimals
    expect(html).toContain("slippage limit 0.00%");
    expect(html).toContain("−0.146%");
    expect(html).toContain("0.10%");
    expect(html).toContain("0.00214428 SOL"); // 5,000 + 100,000 + 2,039,280 lamports
    expect(html).toContain("Obsidian (SOL → USDC), then Whirlpool (USDC → AAPLx)");
    expect(html).toContain("can’t be reversed");
    expect(html).toContain("valid for 20 more seconds");
    expect(html).toContain("The issuer can pause all transfers of the token.");
    expect(html).toContain("I have read this and want this exact swap.");
  });

  it("keeps approval disabled until the buyer confirms the warnings", () => {
    const html = render({ step: "review", order, receivedAtMs: 0, inputKey: "k", warnings: ["The issuer can pause all transfers of the token."] });
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Approve and sign in wallet<\/button>/);
  });

  it("disables approval once the order has expired", () => {
    const html = render({ step: "review", order, receivedAtMs: 0, inputKey: "k", warnings: ["The issuer can pause all transfers of the token."] }, 0);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Approve and sign in wallet<\/button>/);
    expect(html).toContain("This order has expired");
  });

  it.each([
    [{ step: "signing", order } as FlowState, "Waiting for your wallet"],
    [{ step: "submitting", order, signature: SIG } as FlowState, "Transaction submitted"],
    [{ step: "confirming", order, signature: SIG, totalOutputAmount: null } as FlowState, "Confirming"],
    [{ step: "confirmed", order, signature: SIG, totalOutputAmount: "1739536" } as FlowState, "Confirmed on Solana"],
    [{ step: "rejected" } as FlowState, "You declined in your wallet"],
    [{ step: "expired" } as FlowState, "Order expired"],
    [{ step: "failed", message: "The transaction did not land on Solana.", signature: SIG } as FlowState, "Swap failed"],
    [{ step: "unknown", message: "Sent, result unknown.", signature: SIG } as FlowState, "Result not known yet"],
  ])("shows the %s state truthfully", (flow, title) => {
    const html = render(flow);
    expect(html).toContain(title);
    expect(html).not.toContain("Approve and sign in wallet");
    if ("signature" in flow && flow.signature) expect(html).toContain(`https://explorer.solana.com/tx/${SIG}`);
  });

  it("only says confirmed for the confirmed step", () => {
    for (const step of ["submitting", "confirming", "unknown"] as const) {
      const flow = (step === "unknown" ? { step, message: "m", signature: SIG } : step === "confirming" ? { step, order, signature: SIG, totalOutputAmount: null } : { step, order, signature: SIG }) as FlowState;
      expect(render(flow)).not.toContain("Confirmed on Solana");
    }
    expect(render({ step: "confirmed", order, signature: SIG, totalOutputAmount: "1739536" })).toContain("0.0174615 AAPLx delivered");
  });

  it("renders nothing before an order exists", () => {
    expect(render({ step: "idle" })).toBe("");
    expect(render({ step: "ordering" })).toBe("");
  });
});
