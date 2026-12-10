import { getTradeService } from "@/lib/trade/trade.server";
import { respond } from "../respond";

/** GET /api/trade/signature?signature=: onchain confirmation status of a transaction. */
export async function GET(request: Request) {
  const signature = new URL(request.url).searchParams.get("signature");
  return respond(await getTradeService().signature({ signature }));
}
