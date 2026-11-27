const MAX_BODY_BYTES = 4096;
const PROVIDER_TIMEOUT_MS = 10000;
const ALLOWED_ROLES: readonly string[] = ["App builder", "Marketer", "Agency"];

function errorResponse(status: number): Response {
  return Response.json(
    { error: "Couldn't save your email. Try again." },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function readBody(request: Request): Promise<unknown> {
  if (!request.body) throw new Error("Missing body");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length: number = 0;
  let text: string = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("Body too large");
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text) as unknown;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request): Promise<Response> {
  const origin: string | null = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return errorResponse(403);
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return errorResponse(403);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  ) {
    return errorResponse(415);
  }

  let body: unknown;
  try {
    body = await readBody(request);
  } catch {
    return errorResponse(400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return errorResponse(400);
  }
  const fields = body as Record<string, unknown>;
  if (typeof fields.email !== "string" || typeof fields.role !== "string") {
    return errorResponse(400);
  }
  const email: string = fields.email.trim().toLowerCase();
  const role: string = fields.role;
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !ALLOWED_ROLES.includes(role)
  ) {
    return errorResponse(400);
  }

  const apiKey: string | undefined = process.env.BREVO_API_KEY;
  const listId: number = Number(process.env.BREVO_LIST_ID);
  if (!apiKey || !Number.isSafeInteger(listId) || listId <= 0) {
    return errorResponse(503);
  }

  try {
    const response: Response = await fetch(
      "https://api.brevo.com/v3/contacts",
      {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          attributes: { SHIPREELR_ROLE: role },
          listIds: [listId],
          updateEnabled: true,
          // Never override an existing contact's unsubscribe status.
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
      },
    );
    if (!response.ok) return errorResponse(response.status === 429 ? 429 : 502);
    return Response.json(
      { success: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Provider errors can contain personal data; never return or log their body.
    return errorResponse(502);
  }
}
