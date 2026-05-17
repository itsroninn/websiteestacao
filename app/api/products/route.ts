import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, optionsResponse, requireAdmin } from "@/lib/ecommerce/http";
import { productInputSchema } from "@/lib/ecommerce/schemas";

export function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeInactive = searchParams.get("include_inactive") === "true";
  const adminError = includeInactive ? requireAdmin(request) : null;
  if (adminError) return adminError;

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (!includeInactive) query = query.eq("active", true);

  const { data, error } = await query;
  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true, products: data });
}

export async function POST(request: Request) {
  const adminError = requireAdmin(request);
  if (adminError) return adminError;

  const parsed = productInputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return json({ ok: false, message: "Invalid product", fields: parsed.error.flatten().fieldErrors }, 400);
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("products")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error) return json({ ok: false, message: error.message }, 500);

  return json({ ok: true, product: data }, 201);
}
