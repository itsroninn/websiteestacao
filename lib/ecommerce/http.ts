import { NextResponse } from "next/server";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: corsHeaders() });
}

export function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": allowedOrigin(),
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization"
  };
}

export function optionsResponse() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export function requireAdmin(request: Request) {
  const token = process.env.ADMIN_API_TOKEN;
  const auth = request.headers.get("authorization") ?? "";

  if (!token || auth !== `Bearer ${token}`) {
    return json({ ok: false, message: "Unauthorized" }, 401);
  }

  return null;
}

function allowedOrigin() {
  const origin = process.env.SITE_ORIGIN ?? "http://localhost:3000";
  return origin.split(",")[0]?.trim() || "http://localhost:3000";
}
