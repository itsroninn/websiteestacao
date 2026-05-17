import { json, optionsResponse } from "@/lib/ecommerce/http";
import { getShippingQuote } from "@/lib/ecommerce/shipping";
import { z } from "zod";

export function OPTIONS() {
  return optionsResponse();
}

const quoteSchema = z.object({
  postal_code: z.string().min(8).max(16).optional(),
  city_slug: z.string().max(80).optional(),
  delivery_method: z.enum(["local_delivery", "pickup"]).default("local_delivery"),
  subtotal_cents: z.number().int().min(0),
  total_items_count: z.number().int().min(0).optional(),
  total_weight_grams: z.number().int().min(0).optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, message: "Dados inválidos." }, 400);

  const quote = await getShippingQuote(parsed.data);
  return json(quote, quote.ok ? 200 : 400);
}
