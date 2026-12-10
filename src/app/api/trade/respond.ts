import "server-only";

/** JSON response for a Trade service result. Never cached; never echoes secrets. */
export function respond(result: { ok: boolean; status?: number }): Response {
  return Response.json(result, {
    status: result.ok ? 200 : (result.status ?? 500),
    headers: { "cache-control": "no-store" },
  });
}

/** Parse a small JSON request body; null when it is not a JSON object. */
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 64 * 1024) return null;
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const BAD_BODY = { ok: false, status: 400, error: "invalid-body", message: "The request body must be a JSON object." };
