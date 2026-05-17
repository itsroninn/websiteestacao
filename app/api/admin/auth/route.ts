import { NextRequest } from "next/server";
import { json } from "@/lib/ecommerce/http";

export async function POST(req: NextRequest) {
  const { token } = await req.json();
  if (token && token === process.env.ADMIN_API_TOKEN) {
    return json({ ok: true }, 200);
  }
  return json({ ok: false }, 401);
}
