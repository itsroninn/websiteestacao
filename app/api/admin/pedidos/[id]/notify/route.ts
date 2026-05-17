import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const { id: orderId } = await params;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return json({ ok: false, message: "Telegram não configurado." }, 400);

  const supabase = getSupabaseAdmin();
  const [{ data: order }, { data: items }] = await Promise.all([
    supabase.from("orders").select("customer_name, customer_whatsapp, total_cents, delivery_method, delivery_address, status").eq("id", orderId).single(),
    supabase.from("order_items").select("name, size, color, sell_type, quantity, unit_price_cents").eq("order_id", orderId),
  ]);

  if (!order) return json({ ok: false, message: "Pedido não encontrado." }, 404);

  const addr = order.delivery_address as Record<string, string> | null;
  const cityLine = addr?.city ?? "";
  const addrLine = order.delivery_method === "local_delivery" && addr
    ? `${addr.street ?? ""}, ${addr.number ?? ""} — ${addr.neighborhood ?? ""}, ${cityLine}`
    : `Retirada — ${cityLine}`;

  const itemLines = (items ?? []).map((i) => {
    const variant = i.size ? ` (${i.size}${i.color ? ` · ${i.color}` : ""})` : "";
    const grade = i.sell_type === "grade" ? " [GRADE]" : "";
    return `  • ${i.name}${variant}${grade} ×${i.quantity} — R$ ${((i.unit_price_cents * i.quantity) / 100).toFixed(2)}`;
  }).join("\n");

  const text = [
    `🛍 *Pedido ${order.status === "paid" ? "pago" : `(${order.status})`} — teste de notificação*`,
    ``,
    `👤 ${order.customer_name}`,
    `📱 ${order.customer_whatsapp}`,
    `📍 ${addrLine}`,
    ``,
    `*Itens:*`,
    itemLines || "  (sem itens)",
    ``,
    `💰 *Total: R$ ${(order.total_cents / 100).toFixed(2)}*`,
    ``,
    `🔗 Admin: ${process.env.SITE_URL ?? ""}/admin/pedidos`,
  ].join("\n");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown" }),
  });

  const tgData = await res.json();
  if (!tgData.ok) return json({ ok: false, message: tgData.description ?? "Erro Telegram." }, 500);
  return json({ ok: true });
}
