import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, optionsResponse, requireAdmin } from "@/lib/ecommerce/http";

export function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  const adminError = requireAdmin(request);
  if (adminError) return adminError;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const supabase = getSupabaseAdmin();

  let query = supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true, orders: data });
}
