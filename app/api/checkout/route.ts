import { json, optionsResponse } from "@/lib/ecommerce/http";
import { createMercadoPagoPreference } from "@/lib/ecommerce/mercadopago";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getShippingQuote, PEDIDO_MINIMO_CENTS } from "@/lib/ecommerce/shipping";
import { z } from "zod";

export function OPTIONS() { return optionsResponse(); }

const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().min(2).max(120),
    email: z.string().email().optional().or(z.literal("")),
    whatsapp: z.string().min(8).max(24),
  }),
  delivery_method: z.enum(["local_delivery", "pickup"]).default("local_delivery"),
  delivery_address: z.record(z.string(), z.unknown()).default({}),
  notes: z.string().max(1000).optional(),
  consent_lgpd: z.literal(true),
  items: z.array(z.discriminatedUnion("sell_type", [
    z.object({ sell_type: z.literal("unit"), product_id: z.string().uuid(), variant_id: z.string().uuid(), quantity: z.number().int().min(1).max(999) }),
    z.object({ sell_type: z.literal("grade"), product_id: z.string().uuid(), grade_id: z.string().uuid(), quantity: z.number().int().min(1).max(999) }),
  ])).min(1).max(50),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return json({ ok: false, message: "Body inválido." }, 400);

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, message: "Dados inválidos.", fields: parsed.error.flatten().fieldErrors }, 400);

  const input = parsed.data;
  const supabase = getSupabaseAdmin();

  const variantIds = input.items.filter((i) => i.sell_type === "unit").map((i) => (i as { variant_id: string }).variant_id);
  const gradeIds = input.items.filter((i) => i.sell_type === "grade").map((i) => (i as { grade_id: string }).grade_id);

  const [variantsRes, gradesRes] = await Promise.all([
    variantIds.length > 0
      ? supabase.from("product_variants").select("id, product_id, size, color, price_cents, stock_quantity").in("id", variantIds)
      : Promise.resolve({ data: [] as { id: string; product_id: string; size: string; color: string; price_cents: number | null; stock_quantity: number }[], error: null }),
    gradeIds.length > 0
      ? supabase.from("product_grades").select("id, product_id, name, price_cents").in("id", gradeIds)
      : Promise.resolve({ data: [] as { id: string; product_id: string; name: string; price_cents: number }[], error: null }),
  ]);

  if (variantsRes.error) return json({ ok: false, message: variantsRes.error.message }, 500);
  if (gradesRes.error) return json({ ok: false, message: gradesRes.error.message }, 500);

  const variantsById = new Map((variantsRes.data ?? []).map((v) => [v.id, v]));
  const gradesById = new Map((gradesRes.data ?? []).map((g) => [g.id, g]));

  const productIds = [...new Set(input.items.map((i) => i.product_id))];
  const { data: products, error: productsError } = await supabase.from("products").select("id, name, price_cents, active").in("id", productIds);
  if (productsError) return json({ ok: false, message: productsError.message }, 500);
  const productsById = new Map((products ?? []).map((p) => [p.id, p]));

  const orderItems: {
    product_id: string; variant_id: string | null; grade_id: string | null;
    name: string; size: string | null; color: string | null; sell_type: string;
    quantity: number; unit_price_cents: number; total_cents: number;
  }[] = [];

  for (const item of input.items) {
    const product = productsById.get(item.product_id);
    if (!product || !product.active) return json({ ok: false, message: `Produto indisponível: ${item.product_id}` }, 400);

    if (item.sell_type === "unit") {
      const variant = variantsById.get(item.variant_id);
      if (!variant) return json({ ok: false, message: "Variante não encontrada." }, 400);
      if (variant.stock_quantity < item.quantity) return json({ ok: false, message: `Estoque insuficiente: ${product.name} ${variant.size} ${variant.color}` }, 400);
      const price = variant.price_cents ?? product.price_cents;
      orderItems.push({ product_id: item.product_id, variant_id: item.variant_id, grade_id: null, name: product.name, size: variant.size, color: variant.color, sell_type: "unit", quantity: item.quantity, unit_price_cents: price, total_cents: price * item.quantity });
    } else {
      const grade = gradesById.get(item.grade_id);
      if (!grade) return json({ ok: false, message: "Grade não encontrada." }, 400);
      orderItems.push({ product_id: item.product_id, variant_id: null, grade_id: item.grade_id, name: `${product.name} — ${grade.name}`, size: null, color: null, sell_type: "grade", quantity: item.quantity, unit_price_cents: grade.price_cents, total_cents: grade.price_cents * item.quantity });
    }
  }

  const subtotal = orderItems.reduce((s, i) => s + i.total_cents, 0);
  const totalItemsCount = input.items.reduce((sum, item) => sum + item.quantity, 0);
  if (subtotal < PEDIDO_MINIMO_CENTS) return json({ ok: false, message: `Pedido mínimo de R$ ${(PEDIDO_MINIMO_CENTS / 100).toFixed(2)}` }, 400);

  const address = input.delivery_address as Record<string, string>;
  const quote = await getShippingQuote({
    delivery_method: input.delivery_method,
    city_slug: address.city_slug,
    postal_code: address.postal_code,
    subtotal_cents: subtotal,
    total_items_count: totalItemsCount,
  });
  if (!quote.ok || quote.frete_cents === null) {
    return json({ ok: false, message: quote.message ?? "Frete indisponível.", code: quote.code }, 400);
  }

  const frete = quote.frete_cents;
  const total = subtotal + frete;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({ customer_name: input.customer.name, customer_email: input.customer.email || null, customer_whatsapp: input.customer.whatsapp, delivery_method: input.delivery_method, delivery_address: { ...input.delivery_address, shipping_quote: quote }, subtotal_cents: subtotal, delivery_fee_cents: frete, total_cents: total, notes: input.notes ?? null, consent_lgpd: input.consent_lgpd })
    .select("*").single();

  if (orderError) return json({ ok: false, message: orderError.message }, 500);

  const { error: itemsError } = await supabase.from("order_items").insert(orderItems.map((i) => ({ ...i, order_id: order.id })));
  if (itemsError) return json({ ok: false, message: itemsError.message }, 500);

  const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
  let preference: { id: string; init_point?: string; sandbox_init_point?: string };
  try {
    preference = await createMercadoPagoPreference({
      external_reference: order.id,
      notification_url: `${siteUrl}/api/webhooks/mercadopago`,
      items: [
        ...orderItems.map((i) => ({ id: i.product_id, title: i.name, quantity: i.quantity, unit_price: i.unit_price_cents / 100, currency_id: "BRL" as const })),
        ...(frete > 0 ? [{ id: "frete", title: "Entrega", quantity: 1, unit_price: frete / 100, currency_id: "BRL" as const }] : []),
      ],
      payer: { name: input.customer.name, email: input.customer.email || undefined, phone: { number: input.customer.whatsapp } },
      back_urls: { success: `${siteUrl}/pedido/${order.id}?status=success`, pending: `${siteUrl}/pedido/${order.id}?status=pending`, failure: `${siteUrl}/pedido/${order.id}?status=failure` },
      ...(siteUrl.startsWith("https://") ? { auto_return: "approved" as const } : {}),
    });
  } catch (err) {
    return json({ ok: false, message: `Erro MP: ${(err as Error).message}` }, 502);
  }

  await supabase.from("orders").update({ mp_preference_id: preference.id, updated_at: new Date().toISOString() }).eq("id", order.id);
  return json({ ok: true, order_id: order.id, total_cents: total, init_point: preference.init_point, sandbox_init_point: preference.sandbox_init_point }, 201);
}
