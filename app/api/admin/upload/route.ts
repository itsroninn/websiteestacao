import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { json, requireAdmin } from "@/lib/ecommerce/http";

export async function POST(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return json({ ok: false, message: "Nenhum arquivo enviado." }, 400);

  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) return json({ ok: false, message: "Formato inválido. Use JPG, PNG ou WEBP." }, 400);
  if (file.size > 2 * 1024 * 1024) return json({ ok: false, message: "Imagem maior que 2MB." }, 400);

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage
    .from("products")
    .upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });

  if (error) return json({ ok: false, message: error.message }, 500);

  const { data } = supabase.storage.from("products").getPublicUrl(path);
  return json({ ok: true, url: data.publicUrl }, 201);
}
