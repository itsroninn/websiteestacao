"use client";
import { useEffect, useState } from "react";
import { formatBRL } from "@/lib/format";

interface Stats {
  total_orders: number;
  paid_orders: number;
  revenue_cents: number;
  pending_orders: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const token = sessionStorage.getItem("admin_token") ?? "";
    fetch("/api/admin/stats", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => { if (d.ok) setStats(d.stats); });
  }, []);

  const cards = stats
    ? [
        { label: "Pedidos hoje", value: stats.total_orders },
        { label: "Confirmados", value: stats.paid_orders },
        { label: "Pendentes", value: stats.pending_orders },
        { label: "Receita confirmada", value: formatBRL(stats.revenue_cents) },
      ]
    : null;

  return (
    <div>
      <h1 style={{ marginBottom: "1.5rem" }}>Dashboard</h1>

      {cards ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
          {cards.map((c) => (
            <div key={c.label} className="card" style={{ textAlign: "center" }}>
              <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "0.25rem" }}>{c.label}</p>
              <p style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--brand)" }}>{c.value}</p>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ color: "var(--text-muted)" }}>Carregando...</p>
      )}
    </div>
  );
}
