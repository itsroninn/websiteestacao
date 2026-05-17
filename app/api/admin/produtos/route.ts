import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";
import { z } from "zod";

const productSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  price_cents: z.number().int().positive(),
  category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  image_url: z.string().url().nullable().optional(),
  sell_mode: z.enum(["unit", "grade", "both"]).default("both"),
  active: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  const includeVariants = searchParams.get("include_variants") === "true";
  const supabase = getSupabaseAdmin();

  const { data: products, error } = await supabase.from("products").select("*").order("name");
  if (error) return json({ ok: false, message: error.message }, 500);

  if (!includeVariants) return json({ ok: true, products });

  const ids = products.map((p) => p.id);
  const [{ data: variants }, { data: grades }] = await Promise.all([
    supabase.from("product_variants").select("*").in("product_id", ids),
    supabase.from("product_grades").select("*").in("product_id", ids),
  ]);

  const enriched = products.map((p) => ({
    ...p,
    variants: (variants ?? []).filter((v) => v.product_id === p.id),
    grades: (grades ?? []).filter((g) => g.product_id === p.id),
  }));

  return json({ ok: true, products: enriched });
}

export async function POST(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const body = await req.json();
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, message: parsed.error.issues[0].message }, 400);

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("products").insert(parsed.data).select("id").single();
  if (error) return json({ ok: false, message: error.message }, 500);
  return json({ ok: true, id: data.id }, 201);
}
