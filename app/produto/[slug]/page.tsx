import { fetchProductsDirect as fetchProducts } from "@/lib/data";
import ProductClient from "@/app/components/ProductDetailClient";
import { notFound } from "next/navigation";

export const revalidate = 60;

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const products = await fetchProducts();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();
  return <ProductClient product={product} />;
}
