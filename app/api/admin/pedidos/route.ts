import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";

export async function GET(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const supabase = getSupabaseAdmin();
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, status, total_cents, subtotal_cents, delivery_fee_cents, customer_name, customer_email, customer_whatsapp, delivery_method, delivery_address, notes, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return json({ ok: false, message: error.message }, 500);

  type OrderItem = { order_id: string; name: string; size: string | null; color: string | null; sell_type: string; quantity: number; unit_price_cents: number; total_cents: number };

  const orderIds = (orders ?? []).map((o) => o.id);
  const { data: rawItems } = orderIds.length > 0
    ? await supabase.from("order_items").select("order_id, name, size, color, sell_type, quantity, unit_price_cents, total_cents").in("order_id", orderIds)
    : { data: [] as OrderItem[] };

  const items = (rawItems ?? []) as OrderItem[];
  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
    itemsByOrder.get(item.order_id)!.push(item);
  }

  const enriched = (orders ?? []).map((o) => ({ ...o, items: itemsByOrder.get(o.id) ?? [] }));
  return json({ ok: true, orders: enriched });
}
