import { json, optionsResponse } from "@/lib/ecommerce/http";
import { getMercadoPagoPayment, mapPaymentStatus, verifyMercadoPagoSignature } from "@/lib/ecommerce/mercadopago";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export function OPTIONS() { return optionsResponse(); }

export async function POST(request: Request) {
  const url = new URL(request.url);
  const body = await request.json().catch(() => ({}));
  const dataId = url.searchParams.get("data.id") ?? body?.data?.id;
  const eventType = url.searchParams.get("type") ?? body?.type;
  const xSignature = request.headers.get("x-signature") ?? "";
  const xRequestId = request.headers.get("x-request-id") ?? "";
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;

  if (!dataId) return json({ ok: false, message: "Missing payment id" }, 400);

  if (secret) {
    const valid = verifyMercadoPagoSignature({ dataId, xRequestId, xSignature, secret });
    if (!valid) return json({ ok: false, message: "Invalid signature" }, 401);
  } else if (process.env.NODE_ENV === "production") {
    return json({ ok: false, message: "Missing webhook secret" }, 500);
  }

  const payment = await getMercadoPagoPayment(String(dataId));
  const orderId = payment.external_reference;
  const supabase = getSupabaseAdmin();

  const { data: existingOrder } = orderId
    ? await supabase.from("orders").select("id,status").eq("id", orderId).maybeSingle()
    : { data: null };

  await supabase.from("payment_events").insert({
    event_id: String(body?.id ?? ""), event_type: eventType, action: body?.action ?? null,
    payment_id: String(payment.id), order_id: orderId ?? null, payload: body,
  });

  if (!orderId) return json({ ok: true, ignored: "missing external_reference" });

  const nextStatus = mapPaymentStatus(payment.status);
  await supabase.from("orders").update({
    status: nextStatus, mp_payment_id: String(payment.id),
    mp_status: payment.status, mp_status_detail: payment.status_detail ?? null,
    updated_at: new Date().toISOString(),
  }).eq("id", orderId);

  if (nextStatus === "paid" && existingOrder?.status !== "paid") {
    const { data: items } = await supabase
      .from("order_items")
      .select("variant_id, quantity")
      .eq("order_id", orderId)
      .eq("sell_type", "unit");

    for (const item of items ?? []) {
      if (!item.variant_id) continue;
      const { data: ok } = await supabase.rpc("decrement_variant_stock", {
        variant_id_input: item.variant_id,
        quantity_input: item.quantity,
      });
      if (!ok) console.warn(`[webhook] estoque insuficiente variante ${item.variant_id}`);
    }

    await notifyOwner(orderId);
  }

  return json({ ok: true });
}

async function notifyOwner(orderId: string) {
  await notifyTelegram(orderId);

  const webhookUrl = process.env.OWNER_NOTIFICATION_WEBHOOK_URL;
  if (webhookUrl) {
    await fetch(webhookUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "order_paid", order_id: orderId }) }).catch(() => null);
  }
}

async function notifyTelegram(orderId: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const supabase = getSupabaseAdmin();
  const [{ data: order }, { data: items }] = await Promise.all([
    supabase.from("orders").select("customer_name, customer_whatsapp, total_cents, delivery_method, delivery_address").eq("id", orderId).single(),
    supabase.from("order_items").select("name, size, color, sell_type, quantity, unit_price_cents").eq("order_id", orderId),
  ]);

  if (!order) return;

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
    `🛍 *Novo pedido pago!*`,
    ``,
    `👤 ${order.customer_name}`,
    `📱 ${order.customer_whatsapp}`,
    `📍 ${addrLine}`,
    ``,
    `*Itens:*`,
    itemLines,
    ``,
    `💰 *Total: R$ ${(order.total_cents / 100).toFixed(2)}*`,
    ``,
    `🔗 Admin: ${process.env.SITE_URL ?? ""}/admin/pedidos`,
  ].join("\n");

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown" }),
  }).catch(() => null);
}
