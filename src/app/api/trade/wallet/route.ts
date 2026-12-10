import { getTradeService } from "@/lib/trade/trade.server";
import { BAD_BODY, readJsonBody, respond } from "../respond";

/** POST /api/trade/wallet {owner, productId}: SOL, USDC and product balances (read-only). */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return respond(BAD_BODY);
  return respond(await getTradeService().wallet({ owner: body.owner, productId: body.productId }));
}
