import { getTradeService } from "@/lib/trade/trade.server";
import { BAD_BODY, readJsonBody, respond } from "../respond";

/**
 * POST /api/trade/order {productId, input, amount, taker}: a fresh Jupiter
 * order with a transaction to sign, returned only when every purchase check
 * passes on the server. Otherwise 403 with the checks.
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return respond(BAD_BODY);
  return respond(
    await getTradeService().order({ productId: body.productId, input: body.input, amount: body.amount, taker: body.taker }),
  );
}
