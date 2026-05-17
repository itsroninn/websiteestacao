"use client";
import { useEffect, useState, useRef } from "react";
import { formatBRL } from "@/lib/format";

interface Variant { id?: string; size: string; color: string; price_cents: number | null; stock_quantity: number; active: boolean; }
interface GradeItem { size: string; color: string; quantity: number; }
interface Grade { id?: string; name: string; description: string; price_cents: number; items: GradeItem[]; active: boolean; }
interface Product {
  id: string; name: string; slug: string; price_cents: number; category: string | null;
  sell_mode: "unit" | "grade" | "both"; active: boolean; image_url: string | null;
  variants?: Variant[]; grades?: Grade[];
}

function toSlug(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const IS = { background: "rgba(255,255,255,0.06)", border: "1px solid var(--line)", borderRadius: 6, color: "var(--text)", fontFamily: "inherit", fontSize: "0.85rem", padding: "0.4rem 0.6rem", width: "100%" } as React.CSSProperties;

export default function AdminProdutosPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState<"info" | "variants" | "grades">("info");
  const [form, setForm] = useState({ name: "", slug: "", price_brl: "", category: "", sell_mode: "both" as "unit" | "grade" | "both", active: true, image_url: "" });
  const [variants, setVariants] = useState<Variant[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const aH = () => ({ Authorization: `Bearer ${sessionStorage.getItem("admin_token") ?? ""}` });
  const jH = () => ({ "Content-Type": "application/json", ...aH() });

  useEffect(() => { load(); }, []);

  async function load() {
    const r = await fetch("/api/admin/produtos?include_variants=true", { headers: aH() });
    const d = await r.json();
    if (d.ok) setProducts(d.products);
  }

  function startCreate() {
    setCreating(true); setEditing(null); setTab("info");
    setForm({ name: "", slug: "", price_brl: "", category: "", sell_mode: "both", active: true, image_url: "" });
    setVariants([]); setGrades([]); setError("");
  }

  function startEdit(p: Product) {
    setEditing(p); setCreating(false); setTab("info");
    setForm({ name: p.name, slug: p.slug, price_brl: (p.price_cents / 100).toFixed(2).replace(".", ","), category: p.category ?? "", sell_mode: p.sell_mode, active: p.active, image_url: p.image_url ?? "" });
    setVariants((p.variants ?? []).map((v) => ({ ...v })));
    setGrades((p.grades ?? []).map((g) => ({ ...g })));
    setError("");
  }

  async function handleUpload(file: File) {
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/admin/upload", { method: "POST", headers: aH(), body: fd });
    const d = await r.json();
    if (d.ok) setForm((f) => ({ ...f, image_url: d.url }));
    else setError(d.message);
    setUploading(false);
  }

  async function save() {
    setSaving(true); setError("");
    const price_cents = Math.round(parseFloat(form.price_brl.replace(",", ".")) * 100);
    if (isNaN(price_cents) || price_cents <= 0) { setError("Preço inválido."); setSaving(false); return; }

    const body = { name: form.name, slug: form.slug, price_cents, category: form.category || null, sell_mode: form.sell_mode, active: form.active, image_url: form.image_url || null };
    const r = await fetch(editing ? `/api/admin/produtos/${editing.id}` : "/api/admin/produtos", { method: editing ? "PATCH" : "POST", headers: jH(), body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) { setError(d.message ?? "Erro."); setSaving(false); return; }

    const pid = editing?.id ?? d.id;
    for (const v of variants) {
      const vb = { size: v.size, color: v.color, price_cents: v.price_cents, stock_quantity: v.stock_quantity, active: v.active };
      if (v.id) await fetch(`/api/admin/produtos/${pid}/variantes/${v.id}`, { method: "PATCH", headers: jH(), body: JSON.stringify(vb) });
      else await fetch(`/api/admin/produtos/${pid}/variantes`, { method: "POST", headers: jH(), body: JSON.stringify(vb) });
    }
    for (const g of grades) {
      const gb = { name: g.name, description: g.description, price_cents: g.price_cents, items: g.items, active: g.active };
      if (g.id) await fetch(`/api/admin/produtos/${pid}/grades/${g.id}`, { method: "PATCH", headers: jH(), body: JSON.stringify(gb) });
      else await fetch(`/api/admin/produtos/${pid}/grades`, { method: "POST", headers: jH(), body: JSON.stringify(gb) });
    }

    setEditing(null); setCreating(false); load(); setSaving(false);
  }

  const uV = (i: number, k: keyof Variant, v: unknown) => setVariants((x) => x.map((a, j) => j === i ? { ...a, [k]: v } : a));
  const uG = (i: number, k: keyof Grade, v: unknown) => setGrades((x) => x.map((a, j) => j === i ? { ...a, [k]: v } : a));
  const uGI = (gi: number, ii: number, k: keyof GradeItem, v: unknown) => setGrades((x) => x.map((a, j) => j === gi ? { ...a, items: a.items.map((it, ij) => ij === ii ? { ...it, [k]: v } : it) } : a));

  const showForm = editing || creating;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h1>Produtos</h1>
        <button className="button primary" onClick={startCreate}>+ Novo produto</button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: "1.5rem" }}>
          {/* Tabs */}
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem", borderBottom: "1px solid var(--line)", paddingBottom: "0.75rem" }}>
            {(["info", "variants", "grades"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)}
                style={{ padding: "0.35rem 0.9rem", borderRadius: 6, border: "none", background: tab === t ? "var(--brand)" : "var(--surface)", color: tab === t ? "#fff" : "var(--text-muted)", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600 }}>
                {t === "info" ? "Informações" : t === "variants" ? `Variantes (${variants.length})` : `Grades (${grades.length})`}
              </button>
            ))}
          </div>

          {/* TAB INFO */}
          {tab === "info" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
              <div>
                <label style={{ fontSize: "0.82rem", color: "var(--text-muted)", display: "block", marginBottom: "0.4rem" }}>Foto</label>
                <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                  {form.image_url ? <img src={form.image_url} alt="" style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} /> : <div style={{ width: 72, height: 72, background: "var(--line)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>👕</div>}
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                    <button type="button" className="button secondary" style={{ fontSize: "0.8rem", padding: "0.3rem 0.7rem" }} onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? "Enviando..." : "Escolher foto"}</button>
                    {form.image_url && <button type="button" style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "0.8rem" }} onClick={() => setForm((f) => ({ ...f, image_url: "" }))}>Remover</button>}
                  </div>
                </div>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }} />
              </div>
              <div className="field"><label>Nome *</label><input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: editing ? f.slug : toSlug(e.target.value) }))} /></div>
              <div className="field"><label>Slug *</label><input value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div className="field"><label>Preço base (R$) *</label><input value={form.price_brl} onChange={(e) => setForm((f) => ({ ...f, price_brl: e.target.value }))} placeholder="49,90" inputMode="decimal" /></div>
                <div className="field">
                  <label>Modo de venda</label>
                  <select value={form.sell_mode} onChange={(e) => setForm((f) => ({ ...f, sell_mode: e.target.value as "unit" | "grade" | "both" }))}>
                    <option value="unit">Só avulso (peças)</option>
                    <option value="grade">Só grade (kit)</option>
                    <option value="both">Avulso e grade</option>
                  </select>
                </div>
              </div>
              <div className="field"><label>Categoria</label><input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Camisetas, Calças, Vestidos..." /></div>
            </div>
          )}

          {/* TAB VARIANTES */}
          {tab === "variants" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>Cada linha = 1 combinação tamanho+cor. Preço vazio usa o preço base do produto.</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 100px 80px 32px", gap: "0.4rem" }}>
                {["Tamanho","Cor","Preço R$","Estoque",""].map((h) => <span key={h} style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{h}</span>)}
              </div>
              {variants.map((v, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 100px 80px 32px", gap: "0.4rem", alignItems: "center" }}>
                  <input style={IS} placeholder="P, M, G, GG..." value={v.size} onChange={(e) => uV(i, "size", e.target.value)} />
                  <input style={IS} placeholder="Preto, Branco..." value={v.color} onChange={(e) => uV(i, "color", e.target.value)} />
                  <input style={IS} type="number" step="0.01" placeholder="base" value={v.price_cents !== null ? (v.price_cents / 100).toFixed(2) : ""} onChange={(e) => uV(i, "price_cents", e.target.value ? Math.round(parseFloat(e.target.value) * 100) : null)} />
                  <input style={IS} type="number" min={0} value={v.stock_quantity} onChange={(e) => uV(i, "stock_quantity", +e.target.value)} />
                  <button onClick={() => setVariants((x) => x.filter((_, j) => j !== i))} style={{ background: "none", border: "none", color: "#e74c3c", cursor: "pointer" }}>✕</button>
                </div>
              ))}
              <button type="button" className="button secondary" onClick={() => setVariants((x) => [...x, { size: "", color: "", price_cents: null, stock_quantity: 0, active: true }])} style={{ alignSelf: "flex-start", fontSize: "0.85rem" }}>+ Variante</button>
            </div>
          )}

          {/* TAB GRADES */}
          {tab === "grades" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>Grade = kit fechado. Define o preço total e os itens que compõem.</p>
              {grades.map((g, gi) => (
                <div key={gi} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: "0.875rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 110px 28px", gap: "0.5rem", alignItems: "center" }}>
                    <input style={IS} placeholder="Nome (ex: Grade P-G)" value={g.name} onChange={(e) => uG(gi, "name", e.target.value)} />
                    <input style={IS} placeholder="Descrição" value={g.description} onChange={(e) => uG(gi, "description", e.target.value)} />
                    <input style={IS} type="number" step="0.01" placeholder="Preço R$" value={g.price_cents > 0 ? (g.price_cents / 100).toFixed(2) : ""} onChange={(e) => uG(gi, "price_cents", e.target.value ? Math.round(parseFloat(e.target.value) * 100) : 0)} />
                    <button onClick={() => setGrades((x) => x.filter((_, j) => j !== gi))} style={{ background: "none", border: "none", color: "#e74c3c", cursor: "pointer" }}>✕</button>
                  </div>
                  <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", paddingLeft: "0.25rem" }}>Itens da grade:</p>
                  {g.items.map((it, ii) => (
                    <div key={ii} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 80px 28px", gap: "0.4rem", alignItems: "center", paddingLeft: "0.5rem" }}>
                      <input style={IS} placeholder="Tamanho" value={it.size} onChange={(e) => uGI(gi, ii, "size", e.target.value)} />
                      <input style={IS} placeholder="Cor" value={it.color} onChange={(e) => uGI(gi, ii, "color", e.target.value)} />
                      <input style={IS} type="number" min={1} placeholder="Qtd" value={it.quantity} onChange={(e) => uGI(gi, ii, "quantity", +e.target.value)} />
                      <button onClick={() => setGrades((x) => x.map((a, j) => j === gi ? { ...a, items: a.items.filter((_, ij) => ij !== ii) } : a))} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>✕</button>
                    </div>
                  ))}
                  <button type="button" onClick={() => setGrades((x) => x.map((a, j) => j === gi ? { ...a, items: [...a.items, { size: "", color: "", quantity: 1 }] } : a))} style={{ background: "none", border: "none", color: "var(--brand)", cursor: "pointer", fontSize: "0.82rem", textAlign: "left", padding: "0 0.5rem" }}>+ item</button>
                </div>
              ))}
              <button type="button" className="button secondary" onClick={() => setGrades((x) => [...x, { name: "", description: "", price_cents: 0, items: [], active: true }])} style={{ alignSelf: "flex-start", fontSize: "0.85rem" }}>+ Grade</button>
            </div>
          )}

          {error && <div className="form-feedback error" style={{ marginTop: "0.75rem" }}>{error}</div>}
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
            <button className="button primary" onClick={save} disabled={saving || uploading}>{saving ? "Salvando..." : "Salvar"}</button>
            <button className="button secondary" onClick={() => { setEditing(null); setCreating(false); }}>Cancelar</button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {products.length === 0 && <p style={{ color: "var(--text-muted)" }}>Nenhum produto ainda.</p>}
        {products.map((p) => (
          <div key={p.id} className="card" style={{ display: "flex", alignItems: "center", gap: "1rem", opacity: p.active ? 1 : 0.5 }}>
            {p.image_url ? <img src={p.image_url} alt="" style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} /> : <div style={{ width: 52, height: 52, background: "var(--line)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", flexShrink: 0 }}>👕</div>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 600 }}>{p.name}</p>
              <p style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{p.category ?? "Roupas"} · {formatBRL(p.price_cents)} · {p.sell_mode} · {(p.variants ?? []).length} var. · {(p.grades ?? []).length} grades</p>
            </div>
            <button className="button secondary" onClick={() => startEdit(p)} style={{ fontSize: "0.8rem", padding: "0.3rem 0.6rem" }}>Editar</button>
          </div>
        ))}
      </div>
    </div>
  );
}
