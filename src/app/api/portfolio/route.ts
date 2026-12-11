import { getPortfolioService } from "@/lib/portfolio/portfolio.server";
import { BAD_BODY, readJsonBody, respond } from "../trade/respond";

/** POST /api/portfolio {owner}: read-only holdings, prices and allocations for a public Solana address. */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return respond(BAD_BODY);
  return respond(await getPortfolioService().read(body.owner));
}
