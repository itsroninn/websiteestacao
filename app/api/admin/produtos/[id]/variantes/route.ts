import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  const { id: product_id } = await params;
  const body = await req.json();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("product_variants").insert({ ...body, product_id }).select("id").single();
  if (error) return json({ ok: false, message: error.message }, 500);
  return json({ ok: true, id: data.id }, 201);
}
