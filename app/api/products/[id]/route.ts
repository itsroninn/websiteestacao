import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, optionsResponse, requireAdmin } from "@/lib/ecommerce/http";
import { productInputSchema } from "@/lib/ecommerce/schemas";

export function OPTIONS() {
  return optionsResponse();
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const adminError = requireAdmin(request);
  if (adminError) return adminError;

  const { id } = await context.params;
  const parsed = productInputSchema.partial().safeParse(await request.json());
  if (!parsed.success) {
    return json({ ok: false, message: "Invalid product", fields: parsed.error.flatten().fieldErrors }, 400);
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("products")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true, product: data });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const adminError = requireAdmin(request);
  if (adminError) return adminError;

  const { id } = await context.params;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("products")
    .update({ active: false, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true, product: data });
}
