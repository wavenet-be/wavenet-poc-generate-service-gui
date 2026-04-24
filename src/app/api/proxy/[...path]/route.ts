import { type NextRequest, NextResponse } from "next/server";

const STRIP_REQUEST_HEADERS = new Set([
  "host",
  "cookie",
  "x-forwarded-for",
  "x-real-ip",
  "authorization",
]);

const STRIP_RESPONSE_HEADERS = new Set([
  "content-encoding",
  "transfer-encoding",
  "connection",
]);

async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const serviceBaseUrl = process.env.SERVICE_BASE_URL;
  if (!serviceBaseUrl) {
    return NextResponse.json(
      { error: "SERVICE_BASE_URL is not configured" },
      { status: 500 }
    );
  }

  // Normalise base URL: remove trailing slashes
  const normalizedBase = serviceBaseUrl.replace(/\/+$/, "");
  // SSRF guard: the safe prefix includes the trailing slash so that
  // "https://api.example.com.evil.com/..." cannot bypass the check.
  const safePrefix = normalizedBase + "/";

  const { path } = await context.params;
  const search = request.nextUrl.search;
  const targetUrl = `${normalizedBase}/${path.join("/")}${search}`;

  // A03 / A10: validate target URL strictly against the configured base
  if (!targetUrl.startsWith(safePrefix)) {
    return NextResponse.json({ error: "Invalid target URL" }, { status: 400 });
  }

  // Strip sensitive headers before forwarding
  const forwardHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (!STRIP_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders[key] = value;
    }
  });

  const hasBody =
    request.method !== "GET" && request.method !== "HEAD";

  const start = Date.now();

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      body: hasBody ? await request.arrayBuffer() : undefined,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    console.error(`[proxy] ${request.method} ${targetUrl} -> NETWORK ERROR: ${message}`);
    return NextResponse.json(
      { error: "Upstream network error", detail: message },
      { status: 502 }
    );
  }

  const duration = Date.now() - start;
  // A09: log method, path, status, duration — no sensitive data
  console.log(
    `[proxy] ${request.method} /${path.join("/")}${search} -> ${upstream.status} in ${duration}ms`
  );

  // Build response headers, stripping hop-by-hop headers
  const responseHeaders: Record<string, string> = {};
  upstream.headers.forEach((value, key) => {
    if (!STRIP_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders[key] = value;
    }
  });

  const responseBody = await upstream.arrayBuffer();

  return new NextResponse(responseBody, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
