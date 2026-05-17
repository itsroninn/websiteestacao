import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";

export async function GET(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const supabase = getSupabaseAdmin();
  const today = new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("orders")
    .select("status, total_cents")
    .gte("created_at", `${today}T00:00:00`);

  if (error) return json({ ok: false, message: error.message }, 500);

  const stats = {
    total_orders: data.length,
    paid_orders: data.filter((o) => o.status === "paid").length,
    pending_orders: data.filter((o) => o.status === "pending").length,
    revenue_cents: data.filter((o) => o.status === "paid").reduce((s, o) => s + o.total_cents, 0),
  };

  return json({ ok: true, stats });
}
