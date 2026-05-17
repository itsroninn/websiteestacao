"use client";
import { useEffect, useState } from "react";
import { getCart, updateQty, removeFromCart, cartSubtotal, cartKey, type CartItem } from "@/lib/cart";
import { formatBRL } from "@/lib/format";
import Link from "next/link";

const PEDIDO_MINIMO = 15000;

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const load = () => setItems(getCart());
    load();
    window.addEventListener("cart-updated", load);
    return () => window.removeEventListener("cart-updated", load);
  }, []);

  const subtotal = cartSubtotal(items);
  const abaixoMinimo = subtotal < PEDIDO_MINIMO;

  if (items.length === 0) {
    return (
      <div className="container" style={{ padding: "4rem 1.25rem", textAlign: "center" }}>
        <p style={{ fontSize: "2rem" }}>🛒</p>
        <p style={{ color: "var(--text-muted)", margin: "0.75rem 0 1.5rem" }}>Seu carrinho está vazio.</p>
        <Link href="/" className="button primary">Ver produtos</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "2rem 1.25rem", maxWidth: 640 }}>
      <h1 style={{ marginBottom: "1.5rem" }}>Carrinho</h1>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
        {items.map((item) => {
          const key = cartKey(item);
          return (
            <div key={key} className="card" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              {item.image_url ? (
                <img src={item.image_url} alt={item.name} style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
              ) : (
                <div style={{ width: 52, height: 52, background: "var(--line)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "1.2rem" }}>👕</div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600 }}>{item.name}</p>
                <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
                  {item.sell_type === "grade"
                    ? `Grade: ${item.grade_name}`
                    : `${item.size} · ${item.color}`}
                  {" · "}{formatBRL(item.price_cents)}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, padding: "0.3rem 0.6rem" }}>
                <button onClick={() => updateQty(key, item.quantity - 1)} style={{ background: "none", border: "none", color: "var(--text)", cursor: "pointer" }}>−</button>
                <span style={{ minWidth: 20, textAlign: "center" }}>{item.quantity}</span>
                <button onClick={() => updateQty(key, item.quantity + 1)} style={{ background: "none", border: "none", color: "var(--text)", cursor: "pointer" }}>+</button>
              </div>

              <span className="price">{formatBRL(item.price_cents * item.quantity)}</span>
              <button onClick={() => removeFromCart(key)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1.1rem" }}>✕</button>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
          <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
          <span className="price" style={{ fontSize: "1.2rem" }}>{formatBRL(subtotal)}</span>
        </div>
        <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Frete calculado no checkout conforme sua cidade.</p>
      </div>

      {abaixoMinimo && (
        <div className="form-feedback error" style={{ marginBottom: "1rem" }}>
          Pedido mínimo de {formatBRL(PEDIDO_MINIMO)}. Faltam {formatBRL(PEDIDO_MINIMO - subtotal)}.
        </div>
      )}

      <Link href="/checkout" className="button primary" style={{ width: "100%", display: "flex", opacity: abaixoMinimo ? 0.4 : 1, pointerEvents: abaixoMinimo ? "none" : "auto" }}>
        Finalizar pedido →
      </Link>
    </div>
  );
}
