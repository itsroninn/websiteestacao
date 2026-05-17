"use client";
import { useEffect, useState } from "react";
import { formatBRL } from "@/lib/format";

interface OrderItem {
  order_id: string;
  name: string;
  size: string | null;
  color: string | null;
  sell_type: string;
  quantity: number;
  unit_price_cents: number;
  total_cents: number;
}

interface Order {
  id: string;
  status: string;
  total_cents: number;
  subtotal_cents: number;
  delivery_fee_cents: number;
  customer_name: string;
  customer_email: string | null;
  customer_whatsapp: string;
  delivery_method: string;
  delivery_address: Record<string, string>;
  notes: string | null;
  created_at: string;
  items: OrderItem[];
}

const STATUS_OPTIONS = ["pending", "paid", "processing", "shipped", "delivered", "cancelled"];
const STATUS_LABELS: Record<string, string> = {
  pending: "Aguardando", paid: "Pago", processing: "Separando",
  shipped: "Enviado", delivered: "Entregue", cancelled: "Cancelado",
};
const STATUS_COLORS: Record<string, string> = {
  pending: "#f39c12", paid: "#27ae60", processing: "#2980b9",
  shipped: "#8e44ad", delivered: "#27ae60", cancelled: "#e74c3c",
};

function formatAddress(addr: Record<string, string>) {
  if (!addr || Object.keys(addr).length === 0) return null;
  const parts = [addr.street, addr.number, addr.complement, addr.neighborhood, addr.city, addr.state].filter(Boolean);
  return parts.join(", ");
}

export default function AdminPedidosPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [notifying, setNotifying] = useState<string | null>(null);
  const [notified, setNotified] = useState<string | null>(null);

  function token() { return sessionStorage.getItem("admin_token") ?? ""; }

  useEffect(() => {
    fetch("/api/admin/pedidos", { headers: { Authorization: `Bearer ${token()}` } })
      .then((r) => r.json())
      .then((d) => { if (d.ok) setOrders(d.orders); })
      .finally(() => setLoading(false));
  }, []);

  async function sendNotification(id: string) {
    setNotifying(id);
    await fetch(`/api/admin/pedidos/${id}/notify`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token()}` },
    });
    setNotifying(null);
    setNotified(id);
    setTimeout(() => setNotified(null), 2000);
  }

  async function updateStatus(id: string, status: string) {
    setUpdating(id);
    const res = await fetch(`/api/admin/pedidos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    setUpdating(null);
  }

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (loading) return <p style={{ color: "var(--text-muted)" }}>Carregando...</p>;

  return (
    <div>
      <h1 style={{ marginBottom: "1.5rem" }}>Pedidos</h1>

      {orders.length === 0 ? (
        <p style={{ color: "var(--text-muted)" }}>Nenhum pedido ainda.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {orders.map((o) => {
            const isOpen = expanded.has(o.id);
            const addr = formatAddress(o.delivery_address);
            return (
              <div key={o.id} className="card" style={{ padding: 0, overflow: "hidden" }}>
                {/* Header row */}
                <button
                  type="button"
                  onClick={() => toggleExpand(o.id)}
                  style={{ width: "100%", background: "none", border: "none", cursor: "pointer", padding: "1rem", display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center", textAlign: "left" }}
                >
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <p style={{ fontWeight: 700, color: "var(--text)", fontSize: "0.95rem" }}>{o.customer_name}</p>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
                      #{o.id.slice(0, 8).toUpperCase()} · {new Date(o.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · {o.delivery_method === "pickup" ? "Retirada" : "Entrega"}
                    </p>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
                      📱 {o.customer_whatsapp}
                      {o.customer_email ? ` · ✉ ${o.customer_email}` : ""}
                    </p>
                  </div>

                  <span className="price" style={{ fontSize: "1.05rem" }}>{formatBRL(o.total_cents)}</span>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span style={{ width: 9, height: 9, borderRadius: "50%", background: STATUS_COLORS[o.status] ?? "#888", display: "inline-block", flexShrink: 0 }} />
                    <select
                      value={o.status}
                      disabled={updating === o.id}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => { e.stopPropagation(); updateStatus(o.id, e.target.value); }}
                      style={{ background: "var(--surface)", color: "var(--text)", border: "1px solid var(--line)", borderRadius: 6, padding: "0.3rem 0.5rem", fontSize: "0.82rem" }}
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                    </select>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{isOpen ? "▲" : "▼"}</span>
                  </div>
                </button>

                {/* Expanded detail */}
                {isOpen && (
                  <div style={{ borderTop: "1px solid var(--line)", padding: "1rem" }}>
                    {/* Items */}
                    <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>Itens do pedido</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "1rem" }}>
                      {o.items.length === 0 && <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Sem itens registrados.</p>}
                      {o.items.map((item, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface)", borderRadius: 8, padding: "0.5rem 0.75rem", gap: "0.5rem", flexWrap: "wrap" }}>
                          <div>
                            <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>{item.name}</span>
                            {item.size && (
                              <span style={{ marginLeft: "0.5rem", fontSize: "0.78rem", background: "var(--line)", borderRadius: 4, padding: "0.1rem 0.4rem", color: "var(--text-muted)" }}>
                                {item.size}{item.color ? ` · ${item.color}` : ""}
                              </span>
                            )}
                            {item.sell_type === "grade" && (
                              <span style={{ marginLeft: "0.4rem", fontSize: "0.72rem", color: "var(--brand)", fontWeight: 600 }}>GRADE</span>
                            )}
                          </div>
                          <div style={{ textAlign: "right", flexShrink: 0 }}>
                            <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{item.quantity}× {formatBRL(item.unit_price_cents)}</span>
                            <span style={{ marginLeft: "0.5rem", fontWeight: 600 }}>{formatBRL(item.total_cents)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Totals */}
                    <div style={{ borderTop: "1px solid var(--line)", paddingTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.85rem", marginBottom: "0.75rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)" }}>
                        <span>Subtotal</span><span>{formatBRL(o.subtotal_cents)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)" }}>
                        <span>Frete</span><span>{o.delivery_fee_cents === 0 ? "Grátis" : formatBRL(o.delivery_fee_cents)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "0.95rem" }}>
                        <span>Total</span><span>{formatBRL(o.total_cents)}</span>
                      </div>
                    </div>

                    {/* Delivery info */}
                    {addr && (
                      <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                        📍 {addr}
                      </p>
                    )}
                    {o.notes && (
                      <p style={{ fontSize: "0.82rem", background: "var(--surface)", borderRadius: 6, padding: "0.4rem 0.6rem", color: "var(--text)", marginTop: "0.5rem" }}>
                        💬 {o.notes}
                      </p>
                    )}

                    {/* WhatsApp link */}
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
                      <a
                        href={`https://wa.me/55${o.customer_whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá ${o.customer_name}! Seu pedido #${o.id.slice(0,8).toUpperCase()} está ${STATUS_LABELS[o.status]?.toLowerCase()}.`)}`}
                        target="_blank" rel="noopener noreferrer"
                        style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: "#25D366", color: "#fff", padding: "0.4rem 0.9rem", borderRadius: 7, fontSize: "0.82rem", fontWeight: 600, textDecoration: "none" }}
                      >
                        💬 WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={() => sendNotification(o.id)}
                        disabled={notifying === o.id}
                        style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: notified === o.id ? "#27ae60" : "#2481cc", color: "#fff", padding: "0.4rem 0.9rem", borderRadius: 7, fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                      >
                        {notified === o.id ? "✓ Enviado" : notifying === o.id ? "..." : "✈ Telegram"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
