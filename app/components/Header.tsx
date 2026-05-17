"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getCart, cartCount } from "@/lib/cart";

export default function Header() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => setCount(cartCount(getCart()));
    update();
    window.addEventListener("cart-updated", update);
    return () => window.removeEventListener("cart-updated", update);
  }, []);

  return (
    <header style={{ borderBottom: "1px solid var(--line)", position: "sticky", top: 0, zIndex: 100, background: "var(--bg)", backdropFilter: "blur(8px)" }}>
      <div className="container" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem" }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.6rem", textDecoration: "none" }}>
          <span style={{ width: 36, height: 36, borderRadius: 8, background: "var(--brand)", color: "#000", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Archivo Black', sans-serif", fontSize: "0.9rem", fontWeight: 900 }}>CA</span>
          <span style={{ fontFamily: "'Archivo Black', sans-serif", color: "var(--text)", fontSize: "1rem" }}>Conquista Atacarejo</span>
        </Link>

        <Link href="/carrinho" style={{ display: "flex", alignItems: "center", gap: "0.4rem", textDecoration: "none", color: "var(--text)", fontSize: "0.9rem", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, padding: "0.5rem 1rem" }}>
          🛒
          {count > 0 && (
            <span style={{ background: "var(--brand)", color: "#000", borderRadius: 99, padding: "0 0.4rem", fontSize: "0.75rem", fontWeight: 700 }}>{count}</span>
          )}
        </Link>
      </div>
    </header>
  );
}
