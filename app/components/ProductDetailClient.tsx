"use client";
import type { Product, ProductVariant, ProductGrade } from "@/lib/api";
import { formatBRL } from "@/lib/format";
import { addToCart, getCart, cartCount } from "@/lib/cart";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function ProductDetailClient({ product: p }: { product: Product }) {
  const [mode, setMode] = useState<"unit" | "grade">(p.sell_mode === "grade" ? "grade" : "unit");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedGrade, setSelectedGrade] = useState<ProductGrade | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [cartQty, setCartQty] = useState(0);

  useEffect(() => {
    const update = () => setCartQty(cartCount(getCart()));
    update();
    window.addEventListener("cart-updated", update);
    return () => window.removeEventListener("cart-updated", update);
  }, []);

  const variants = p.variants ?? [];
  const grades = p.grades ?? [];

  const sizes = [...new Set(variants.map((v) => v.size))].sort();
  const colorsForSize = selectedSize
    ? variants.filter((v) => v.size === selectedSize && v.stock_quantity > 0).map((v) => v.color)
    : [];
  const selectedVariant: ProductVariant | undefined = variants.find(
    (v) => v.size === selectedSize && v.color === selectedColor
  );
  const variantPrice = selectedVariant?.price_cents ?? p.price_cents;
  const outOfStock = selectedVariant ? selectedVariant.stock_quantity === 0 : false;
  const lowStock = selectedVariant && selectedVariant.stock_quantity > 0 && selectedVariant.stock_quantity <= 3;

  function handleAdd() {
    if (mode === "unit") {
      if (!selectedVariant) return;
      addToCart({
        product_id: p.id, slug: p.slug, name: p.name,
        image_url: p.image_url ?? undefined,
        variant_id: selectedVariant.id,
        size: selectedSize, color: selectedColor,
        price_cents: variantPrice,
        weight_grams: p.weight_grams ?? undefined,
        sell_type: "unit",
      }, qty);
    } else {
      if (!selectedGrade) return;
      addToCart({
        product_id: p.id, slug: p.slug, name: p.name,
        image_url: p.image_url ?? undefined,
        grade_id: selectedGrade.id,
        grade_name: selectedGrade.name,
        price_cents: selectedGrade.price_cents,
        weight_grams: p.weight_grams ?? undefined,
        sell_type: "grade",
      }, qty);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  const canAdd = mode === "unit" ? !!selectedVariant && !outOfStock : !!selectedGrade;

  return (
    <div className="container" style={{ padding: "2rem 1.25rem", maxWidth: 640 }}>
      <Link href="/" style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>← Voltar ao catálogo</Link>

      <div className="card" style={{ marginTop: "1.5rem" }}>
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 8, marginBottom: "1.25rem" }} />
        ) : (
          <div style={{ width: "100%", height: 200, background: "var(--line)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "3rem", marginBottom: "1.25rem" }}>👕</div>
        )}

        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>{p.category ?? "Roupas"}</span>
        <h1 style={{ fontSize: "1.4rem", margin: "0.25rem 0 0.5rem" }}>{p.name}</h1>
        {p.description && <p style={{ color: "var(--text-muted)", marginBottom: "1rem", lineHeight: 1.6 }}>{p.description}</p>}

        {p.sell_mode === "both" && (
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem" }}>
            {(["unit", "grade"] as const).map((m) => (
              <button key={m} type="button"
                onClick={() => { setMode(m); setSelectedGrade(null); setSelectedSize(""); setSelectedColor(""); }}
                className="button"
                style={{ flex: 1, background: mode === m ? "var(--brand)" : "var(--surface)", color: mode === m ? "#fff" : "var(--text)", border: "1px solid var(--line)" }}>
                {m === "unit" ? "🏷 Peça avulsa" : "📦 Grade fechada"}
              </button>
            ))}
          </div>
        )}

        {mode === "unit" && (
          <>
            {sizes.length === 0 ? (
              <p style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>Sem variantes cadastradas.</p>
            ) : (
              <>
                <div style={{ marginBottom: "1rem" }}>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Tamanho</p>
                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    {sizes.map((s) => {
                      const available = variants.some((v) => v.size === s && v.stock_quantity > 0);
                      return (
                        <button key={s} type="button"
                          onClick={() => { setSelectedSize(s); setSelectedColor(""); }}
                          disabled={!available}
                          style={{ padding: "0.4rem 0.9rem", borderRadius: 6, border: `1px solid ${selectedSize === s ? "var(--brand)" : "var(--line)"}`, background: selectedSize === s ? "rgba(124,58,237,0.15)" : "var(--surface)", color: available ? "var(--text)" : "var(--text-muted)", cursor: available ? "pointer" : "not-allowed", fontWeight: selectedSize === s ? 700 : 400, opacity: available ? 1 : 0.4, fontSize: "0.9rem" }}>
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedSize && (
                  <div style={{ marginBottom: "1.25rem" }}>
                    <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Cor</p>
                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      {colorsForSize.map((c) => (
                        <button key={c} type="button" onClick={() => setSelectedColor(c)}
                          style={{ padding: "0.4rem 0.9rem", borderRadius: 6, border: `1px solid ${selectedColor === c ? "var(--brand)" : "var(--line)"}`, background: selectedColor === c ? "rgba(124,58,237,0.15)" : "var(--surface)", color: "var(--text)", cursor: "pointer", fontWeight: selectedColor === c ? 700 : 400, fontSize: "0.9rem" }}>
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedVariant && (
                  <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.75rem" }}>
                    <span className="price" style={{ fontSize: "1.5rem" }}>{formatBRL(variantPrice)}</span>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>/ peça</span>
                  </div>
                )}
                {lowStock && <p style={{ color: "#f39c12", fontSize: "0.85rem", marginBottom: "0.5rem" }}>⚠ Últimas {selectedVariant!.stock_quantity} peças</p>}
                {outOfStock && <p style={{ color: "#e74c3c", fontSize: "0.85rem", marginBottom: "0.5rem" }}>Sem estoque neste tamanho/cor</p>}
              </>
            )}
          </>
        )}

        {mode === "grade" && (
          <div style={{ marginBottom: "1.25rem" }}>
            {grades.length === 0 ? (
              <p style={{ color: "var(--text-muted)" }}>Sem grades cadastradas.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {grades.map((g) => (
                  <button key={g.id} type="button" onClick={() => setSelectedGrade(g)}
                    style={{ background: selectedGrade?.id === g.id ? "rgba(124,58,237,0.12)" : "var(--surface)", border: `1px solid ${selectedGrade?.id === g.id ? "var(--brand)" : "var(--line)"}`, borderRadius: 10, padding: "1rem", cursor: "pointer", textAlign: "left" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <p style={{ fontWeight: 600, color: "var(--text)" }}>{g.name}</p>
                      <span className="price" style={{ fontSize: "1.1rem" }}>{formatBRL(g.price_cents)}</span>
                    </div>
                    {g.description && <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>{g.description}</p>}
                    <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                      {(g.items as { size: string; color: string; quantity: number }[]).map((item, i) => (
                        <span key={i} style={{ fontSize: "0.75rem", background: "var(--line)", borderRadius: 4, padding: "0.15rem 0.45rem", color: "var(--text-muted)" }}>
                          {item.size} {item.color} ×{item.quantity}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {canAdd && (
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, padding: "0.4rem 0.75rem" }}>
              <button onClick={() => setQty(Math.max(1, qty - 1))} style={{ background: "none", border: "none", color: "var(--text)", cursor: "pointer", fontSize: "1.1rem" }}>−</button>
              <span style={{ minWidth: 24, textAlign: "center" }}>{qty}</span>
              <button onClick={() => setQty(qty + 1)} style={{ background: "none", border: "none", color: "var(--text)", cursor: "pointer", fontSize: "1.1rem" }}>+</button>
            </div>
            <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
              = {formatBRL((mode === "unit" ? variantPrice : selectedGrade!.price_cents) * qty)}
            </span>
          </div>
        )}

        <button className="button primary" style={{ width: "100%" }} onClick={handleAdd} disabled={!canAdd}>
          {added ? "✓ Adicionado ao carrinho" : "Adicionar ao carrinho"}
        </button>
      </div>

      {/* Floating cart button */}
      {cartQty > 0 && (
        <Link href="/carrinho" style={{
          position: "fixed", bottom: "1.5rem", right: "1.5rem", zIndex: 200,
          display: "flex", alignItems: "center", gap: "0.6rem",
          background: "var(--brand)", color: "#fff",
          padding: "0.75rem 1.25rem", borderRadius: 50,
          fontWeight: 700, fontSize: "0.95rem", textDecoration: "none",
          boxShadow: "0 4px 20px rgba(124,58,237,0.5)",
        }}>
          🛒
          <span style={{ background: "rgba(255,255,255,0.25)", borderRadius: 99, padding: "0.1rem 0.5rem", fontSize: "0.8rem" }}>{cartQty}</span>
          Ver carrinho
        </Link>
      )}
    </div>
  );
}
