import { fetchProductsDirect as fetchProducts } from "@/lib/data";
import CatalogClient from "./components/CatalogClient";

export const revalidate = 60;

export default async function Home() {
  const products = await fetchProducts();
  const categories = Array.from(new Set(products.map((p) => p.category ?? "Geral"))).sort();

  return (
    <div className="container" style={{ padding: "2rem 1.25rem" }}>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.8rem", marginBottom: "0.25rem" }}>Atacarejo Roupas</h1>
        <p style={{ color: "var(--text-muted)" }}>Peças avulsas ou grades fechadas. Pedido mínimo R$ 150,00.</p>
      </div>
      <CatalogClient products={products} categories={categories} />
    </div>
  );
}
