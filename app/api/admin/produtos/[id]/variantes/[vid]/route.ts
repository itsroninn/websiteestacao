import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; vid: string }> }) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  const { vid } = await params;
  const body = await req.json();
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("product_variants").update(body).eq("id", vid);
  if (error) return json({ ok: false, message: error.message }, 500);
  return json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string; vid: string }> }) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  const { vid } = await params;
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("product_variants").delete().eq("id", vid);
  if (error) return json({ ok: false, message: error.message }, 500);
  return json({ ok: true });
}
