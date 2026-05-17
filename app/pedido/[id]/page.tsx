"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { formatBRL } from "@/lib/format";

interface OrderDetail {
  id: string;
  status: string;
  total_cents: number;
  delivery_method: string;
  created_at: string;
  customer_name: string;
  customer_whatsapp: string;
  city: string;
  items: { name: string; quantity: number; unit_price_cents: number }[];
}

const STATUS_LABEL: Record<string, { label: string; color: string; icon: string }> = {
  pending:    { label: "Aguardando pagamento", color: "#f39c12", icon: "⏳" },
  paid:       { label: "Pagamento confirmado", color: "#27ae60", icon: "✅" },
  processing: { label: "Em separação",         color: "#2980b9", icon: "📦" },
  shipped:    { label: "Saiu para entrega",     color: "#8e44ad", icon: "🚚" },
  delivered:  { label: "Entregue",              color: "#27ae60", icon: "🏠" },
  cancelled:  { label: "Cancelado",             color: "#e74c3c", icon: "❌" },
};

export default function OrderPage({ params }: { params: { id: string } }) {
  const searchParams = useSearchParams();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/pedidos/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setOrder(d.order);
        else setError(d.message ?? "Pedido não encontrado.");
      })
      .catch(() => setError("Erro ao buscar pedido."))
      .finally(() => setLoading(false));
  }, [params.id]);

  const statusHint = searchParams.get("status");

  if (loading) {
    return <div className="container" style={{ padding: "4rem 1.25rem", textAlign: "center" }}><p style={{ color: "var(--text-muted)" }}>Carregando...</p></div>;
  }

  if (error || !order) {
    return (
      <div className="container" style={{ padding: "4rem 1.25rem", textAlign: "center" }}>
        <p style={{ color: "var(--text-muted)" }}>{error || "Pedido não encontrado."}</p>
        <Link href="/" className="button primary" style={{ marginTop: "1.5rem", display: "inline-flex" }}>Voltar ao catálogo</Link>
      </div>
    );
  }

  const st = STATUS_LABEL[order.status] ?? { label: order.status, color: "#888", icon: "•" };

  return (
    <div className="container" style={{ padding: "2rem 1.25rem", maxWidth: 560 }}>
      <div className="card" style={{ textAlign: "center", marginBottom: "1.5rem", padding: "2rem" }}>
        <p style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>{st.icon}</p>
        <h1 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>Pedido #{order.id.slice(0, 8).toUpperCase()}</h1>
        <span style={{ display: "inline-block", background: st.color + "22", color: st.color, border: `1px solid ${st.color}44`, borderRadius: 20, padding: "0.3rem 0.9rem", fontSize: "0.85rem", fontWeight: 600 }}>
          {st.label}
        </span>
        {statusHint === "pending" && order.status === "pending" && (
          <p style={{ marginTop: "1rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Assim que o pagamento for confirmado, você receberá uma mensagem no WhatsApp.
          </p>
        )}
      </div>

      <div className="card" style={{ marginBottom: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        <h3 style={{ marginBottom: "0.25rem" }}>Resumo</h3>
        {order.items.map((item, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
            <span style={{ color: "var(--text-muted)" }}>{item.name} × {item.quantity}</span>
            <span>{formatBRL(item.unit_price_cents * item.quantity)}</span>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--line)", paddingTop: "0.5rem", fontWeight: 700, marginTop: "0.25rem" }}>
          <span>Total</span>
          <span className="price">{formatBRL(order.total_cents)}</span>
        </div>
      </div>

      <div className="card" style={{ marginBottom: "1.5rem", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        <p><span style={{ color: "var(--text-muted)" }}>Nome:</span> {order.customer_name}</p>
        <p><span style={{ color: "var(--text-muted)" }}>WhatsApp:</span> {order.customer_whatsapp}</p>
        <p><span style={{ color: "var(--text-muted)" }}>Cidade:</span> {order.city}</p>
        <p><span style={{ color: "var(--text-muted)" }}>Entrega:</span> {order.delivery_method === "pickup" ? "Retirada na loja" : "Entrega em domicílio"}</p>
      </div>

      <Link href="/" className="button secondary" style={{ width: "100%", display: "flex" }}>Fazer novo pedido</Link>
    </div>
  );
}
