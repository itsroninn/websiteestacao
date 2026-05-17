import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, optionsResponse } from "@/lib/ecommerce/http";

export function OPTIONS() { return optionsResponse(); }

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = getSupabaseAdmin();

  const { data: order, error } = await supabase
    .from("orders")
    .select("id, status, total_cents, delivery_method, delivery_address, created_at, customer_name, customer_whatsapp, order_items(name, quantity, unit_price_cents)")
    .eq("id", id)
    .single();

  if (error || !order) return json({ ok: false, message: "Pedido não encontrado." }, 404);

  return json({
    ok: true,
    order: {
      id: order.id,
      status: order.status,
      total_cents: order.total_cents,
      delivery_method: order.delivery_method,
      created_at: order.created_at,
      customer_name: order.customer_name,
      customer_whatsapp: order.customer_whatsapp,
      city: (order.delivery_address as Record<string, string>)?.city ?? "",
      items: order.order_items,
    },
  });
}
