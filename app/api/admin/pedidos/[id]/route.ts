import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";

const VALID_STATUSES = ["pending", "paid", "processing", "shipped", "delivered", "cancelled"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const { id } = await params;
  const { status } = await req.json();
  if (!VALID_STATUSES.includes(status)) return json({ ok: false, message: "Status inválido." }, 400);

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true });
}
