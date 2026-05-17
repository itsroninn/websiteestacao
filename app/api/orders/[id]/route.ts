import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, optionsResponse, requireAdmin } from "@/lib/ecommerce/http";
import { z } from "zod";

const updateOrderSchema = z.object({
  status: z.enum(["pending_payment", "paid", "preparing", "ready", "delivered", "canceled", "refunded", "payment_failed"]).optional(),
  notes: z.string().max(1000).optional().nullable()
});

export function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const adminError = requireAdmin(request);
  if (adminError) return adminError;

  const { id } = await context.params;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .single();

  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true, order: data });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const adminError = requireAdmin(request);
  if (adminError) return adminError;

  const parsed = updateOrderSchema.safeParse(await request.json());
  if (!parsed.success) {
    return json({ ok: false, message: "Invalid order update", fields: parsed.error.flatten().fieldErrors }, 400);
  }

  const { id } = await context.params;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("orders")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*, order_items(*)")
    .single();

  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true, order: data });
}
