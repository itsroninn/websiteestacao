"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    if (res.ok) {
      sessionStorage.setItem("admin_token", token);
      router.replace("/admin");
    } else {
      setError("Token inválido.");
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "1.5rem" }}>
      <div className="card" style={{ width: "100%", maxWidth: 360 }}>
        <h1 style={{ fontSize: "1.3rem", marginBottom: "1.5rem" }}>⚙ Admin Conquista Atacarejo</h1>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="field">
            <label>Token de acesso</label>
            <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="••••••••••••" autoFocus />
          </div>
          {error && <div className="form-feedback error">{error}</div>}
          <button type="submit" className="button primary" disabled={loading || !token}>
            {loading ? "Verificando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
