"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    const token = sessionStorage.getItem("admin_token");
    if (!token) {
      if (pathname !== "/admin/login") router.replace("/admin/login");
      else setAuthed(false);
    } else {
      setAuthed(true);
    }
  }, [pathname, router]);

  if (authed === null) return null;
  if (!authed && pathname === "/admin/login") return <>{children}</>;
  if (!authed) return null;

  function logout() {
    sessionStorage.removeItem("admin_token");
    router.replace("/admin/login");
  }

  const nav = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/pedidos", label: "Pedidos" },
    { href: "/admin/produtos", label: "Produtos" },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <nav style={{ width: 200, background: "var(--surface)", borderRight: "1px solid var(--line)", padding: "1.5rem 1rem", display: "flex", flexDirection: "column", gap: "0.5rem", flexShrink: 0 }}>
        <p style={{ fontWeight: 700, marginBottom: "0.75rem", color: "var(--brand)" }}>⚙ Admin CA</p>
        {nav.map((n) => (
          <Link key={n.href} href={n.href} style={{ padding: "0.5rem 0.75rem", borderRadius: 6, color: pathname === n.href ? "var(--brand)" : "var(--text-muted)", background: pathname === n.href ? "rgba(230,126,34,0.1)" : "transparent", textDecoration: "none", fontSize: "0.9rem" }}>
            {n.label}
          </Link>
        ))}
        <button onClick={logout} style={{ marginTop: "auto", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", textAlign: "left", padding: "0.5rem 0.75rem", fontSize: "0.85rem" }}>Sair</button>
      </nav>
      <main style={{ flex: 1, padding: "2rem", overflowY: "auto" }}>{children}</main>
    </div>
  );
}
