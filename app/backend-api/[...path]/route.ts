import { NextRequest, NextResponse } from "next/server";

const COOKIE = "forge_session";
const backend = process.env.BACKEND_API_URL || "http://localhost:4000";
type Context = { params: Promise<{ path: string[] }> };

async function forward(request: NextRequest, context: Context) {
  const { path } = await context.params;
  const target = new URL(`/api/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`, backend);
  const headers = new Headers(request.headers);
  headers.delete("host"); headers.delete("cookie");
  const token = request.cookies.get(COOKIE)?.value;
  if (token) headers.set("authorization", `Bearer ${token}`);
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer();
  let upstream: Response;
  try { upstream = await fetch(target, { method: request.method, headers, body, cache: "no-store", redirect: "manual" }); }
  catch { return NextResponse.json({ success: false, message: "Backend unavailable. Start the compiler API and try again." }, { status: 502 }); }

  const bytes = await upstream.arrayBuffer();
  const contentType = upstream.headers.get("content-type") || "application/json";
  const response = new NextResponse(upstream.status === 204 || upstream.status === 205 || upstream.status === 304 ? null : bytes, { status: upstream.status, headers: { "content-type": contentType } });
  if ((path.join("/") === "auth/login" || path.join("/") === "auth/google") && upstream.ok) {
    try {
      const payload = JSON.parse(new TextDecoder().decode(bytes)) as { data?: { token?: unknown } };
      if (typeof payload.data?.token === "string") response.cookies.set(COOKIE, payload.data.token, {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
      });
    } catch { /* Preserve the upstream response; the client will show its normal response error. */ }
  }
  if (path.join("/") === "auth/logout") response.cookies.set(COOKIE, "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0,
  });
  return response;
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;



