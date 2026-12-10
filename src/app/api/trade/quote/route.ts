import { getTradeService } from "@/lib/trade/trade.server";
import { respond } from "../respond";

/** GET /api/trade/quote?product=&input=sol|usdc&amount=<raw>: a Jupiter quote with no transaction. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  return respond(await getTradeService().quote({ productId: q.get("product"), input: q.get("input"), amount: q.get("amount") }));
}
