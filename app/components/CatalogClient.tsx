"use client";
import { useState, useEffect } from "react";
import type { Product, ProductGrade } from "@/lib/api";
import { formatBRL } from "@/lib/format";
import { getSupabaseClient } from "@/lib/supabase/client";
import { addToCart } from "@/lib/cart";
import Link from "next/link";

type GradeWithProduct = ProductGrade & { product_name: string; product_id: string; product_slug: string };
type Props = { products: Product[]; categories: string[] };

export default function CatalogClient({ products: initial, categories }: Props) {
  const [products, setProducts] = useState<Product[]>(initial);
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [view, setView] = useState<"produtos" | "kits">("produtos");
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel("variants-realtime")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "product_variants" }, (payload) => {
        setProducts((prev) => prev.map((p) => ({
          ...p,
          variants: (p.variants ?? []).map((v) => v.id === payload.new.id ? { ...v, ...(payload.new as typeof v) } : v),
        })));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const allGrades: GradeWithProduct[] = products.flatMap((p) =>
    (p.grades ?? []).filter((g) => g.active && p.sell_mode !== "unit").map((g) => ({
      ...g,
      product_name: p.name,
      product_id: p.id,
      product_slug: p.slug,
    }))
  );

  const filtered = activeCategory === "Todos"
    ? products
    : products.filter((p) => (p.category ?? "Roupas") === activeCategory);

  function hasStock(p: Product) {
    const variants = p.variants ?? [];
    if (variants.length === 0) return true;
    return variants.some((v) => v.stock_quantity > 0);
  }

  function availableSizes(p: Product) {
    const variants = p.variants ?? [];
    return [...new Set(variants.filter((v) => v.stock_quantity > 0).map((v) => v.size))].sort();
  }

  function handleAddGrade(grade: GradeWithProduct) {
    addToCart({
      product_id: grade.product_id,
      slug: grade.product_slug,
      name: grade.product_name,
      grade_id: grade.id,
      grade_name: grade.name,
      price_cents: grade.price_cents,
      weight_grams: products.find((p) => p.id === grade.product_id)?.weight_grams ?? undefined,
      sell_type: "grade",
    }, 1);
    setAddedId(grade.id);
    setTimeout(() => setAddedId(null), 1500);
  }

  return (
    <>
      {/* View toggle */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
        <button onClick={() => setView("produtos")} className="button"
          style={{ padding: "0.45rem 1.25rem", fontWeight: 600, background: view === "produtos" ? "var(--brand)" : "var(--surface)", color: view === "produtos" ? "#fff" : "var(--text)", border: "1px solid var(--line)" }}>
          🏷 Peças avulsas
        </button>
        <button onClick={() => setView("kits")} className="button"
          style={{ padding: "0.45rem 1.25rem", fontWeight: 600, background: view === "kits" ? "var(--brand)" : "var(--surface)", color: view === "kits" ? "#fff" : "var(--text)", border: "1px solid var(--line)", position: "relative" }}>
          📦 Kits{allGrades.length > 0 && <span style={{ marginLeft: "0.4rem", background: view === "kits" ? "rgba(255,255,255,0.3)" : "var(--brand)", color: "#fff", borderRadius: 10, fontSize: "0.7rem", padding: "0.05rem 0.45rem" }}>{allGrades.length}</span>}
        </button>
      </div>

      {/* ── KITS VIEW ── */}
      {view === "kits" && (
        <>
          {allGrades.length === 0 ? (
            <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "3rem" }}>Nenhum kit cadastrado.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
              {allGrades.map((g) => (
                <div key={g.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{g.product_name}</span>
                    <p style={{ fontWeight: 700, fontSize: "1rem", margin: "0.2rem 0 0.15rem", color: "var(--text)" }}>📦 {g.name}</p>
                    {g.description && <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", lineHeight: 1.5 }}>{g.description}</p>}
                  </div>

                  {/* Items breakdown */}
                  <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                    {(g.items as { size: string; color: string; quantity: number }[]).map((item, i) => (
                      <span key={i} style={{ fontSize: "0.75rem", background: "var(--line)", borderRadius: 4, padding: "0.15rem 0.45rem", color: "var(--text-muted)" }}>
                        {item.size} {item.color} ×{item.quantity}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto" }}>
                    <span className="price" style={{ fontSize: "1.15rem" }}>{formatBRL(g.price_cents)}</span>
                    <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {(g.items as { quantity: number }[]).reduce((s, i) => s + i.quantity, 0)} peças
                    </span>
                  </div>

                  <button
                    className="button primary"
                    onClick={() => handleAddGrade(g)}
                    style={{ width: "100%" }}
                  >
                    {addedId === g.id ? "✓ Adicionado" : "Adicionar ao carrinho"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── PRODUTOS VIEW ── */}
      {view === "produtos" && (
        <>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
            {["Todos", ...categories].map((cat) => (
              <button key={cat} onClick={() => setActiveCategory(cat)} className="button"
                style={{ padding: "0.4rem 1rem", fontSize: "0.85rem", background: activeCategory === cat ? "var(--brand)" : "var(--surface)", color: activeCategory === cat ? "#fff" : "var(--text)", border: "1px solid var(--line)" }}>
                {cat}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
            {filtered.map((p) => {
              const inStock = hasStock(p);
              const sizes = availableSizes(p);
              return (
                <div key={p.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <Link href={`/produto/${p.slug}`} style={{ textDecoration: "none" }}>
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} style={{ width: "100%", height: 200, objectFit: "cover", borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: "100%", height: 200, background: "var(--line)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: "2.5rem" }}>👕</div>
                    )}
                  </Link>

                  <div style={{ flex: 1 }}>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{p.category ?? "Roupas"}</span>
                    <Link href={`/produto/${p.slug}`} style={{ display: "block", fontWeight: 600, color: "var(--text)", margin: "0.2rem 0", textDecoration: "none" }}>{p.name}</Link>
                    <span className="price" style={{ fontSize: "1.1rem" }}>
                      {p.sell_mode === "grade" ? "Grade a partir de " : ""}{formatBRL(p.price_cents)}
                    </span>

                    {sizes.length > 0 && (
                      <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap", marginTop: "0.4rem" }}>
                        {sizes.slice(0, 6).map((s) => (
                          <span key={s} style={{ fontSize: "0.7rem", background: "var(--line)", borderRadius: 4, padding: "0.1rem 0.35rem", color: "var(--text-muted)" }}>{s}</span>
                        ))}
                        {sizes.length > 6 && <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>+{sizes.length - 6}</span>}
                      </div>
                    )}
                  </div>

                  {!inStock ? (
                    <span className="badge out" style={{ textAlign: "center" }}>Sem estoque</span>
                  ) : (
                    <Link href={`/produto/${p.slug}`} className="button primary" style={{ width: "100%", display: "flex" }}>
                      {p.sell_mode === "grade" ? "Ver grades" : "Escolher tamanho"}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "3rem" }}>Nenhum produto nesta categoria.</p>
          )}
        </>
      )}
    </>
  );
}
