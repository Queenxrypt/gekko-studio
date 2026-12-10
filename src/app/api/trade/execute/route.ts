import { getTradeService } from "@/lib/trade/trade.server";
import { BAD_BODY, readJsonBody, respond } from "../respond";

/**
 * POST /api/trade/execute {productId, requestId, signedTransaction}: submits a
 * transaction the user signed in their wallet through Jupiter /execute. Only
 * orders issued by /api/trade/order are accepted, once each. The signed
 * transaction is never logged.
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return respond(BAD_BODY);
  return respond(
    await getTradeService().execute({
      productId: body.productId,
      requestId: body.requestId,
      signedTransaction: body.signedTransaction,
    }),
  );
}
