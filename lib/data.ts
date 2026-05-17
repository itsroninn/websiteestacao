import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Product } from "@/lib/api";

export async function fetchProductsDirect(): Promise<Product[]> {
  const supabase = getSupabaseAdmin();
  const { data: products } = await supabase
    .from("products")
    .select("id, name, slug, description, price_cents, image_url, category, sell_mode, active")
    .eq("active", true)
    .order("name");

  if (!products?.length) return [];

  const ids = products.map((p) => p.id);

  const [{ data: variants }, { data: grades }] = await Promise.all([
    supabase.from("product_variants").select("*").in("product_id", ids).eq("active", true),
    supabase.from("product_grades").select("*").in("product_id", ids).eq("active", true),
  ]);

  return products.map((p) => ({
    ...p,
    variants: (variants ?? []).filter((v) => v.product_id === p.id),
    grades: (grades ?? []).filter((g) => g.product_id === p.id),
  })) as Product[];
}
