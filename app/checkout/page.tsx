"use client";
import { useEffect, useState } from "react";
import { getCart, clearCart, cartSubtotal, type CartItem } from "@/lib/cart";
import { fetchShippingConfig, fetchShippingQuote, submitCheckout, pickRedirectUrl, type City, type ShippingMode, type ShippingQuote } from "@/lib/api";
import { formatBRL } from "@/lib/format";

const WHATSAPP = "5577991234567";
const FRETE_GRATIS_ACIMA = 60000;

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [shippingMode, setShippingMode] = useState<ShippingMode>("local_city");
  const [citySlug, setCitySlug] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [shippingQuote, setShippingQuote] = useState<ShippingQuote | null>(null);
  const [delivery, setDelivery] = useState<"local_delivery" | "pickup">("local_delivery");
  const [form, setForm] = useState({ name: "", whatsapp: "", email: "", street: "", number: "", neighborhood: "", city: "", state: "", notes: "" });
  const [lgpd, setLgpd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setItems(getCart());
    fetchShippingConfig().then((config) => {
      setShippingMode(config.mode);
      setCities(config.cities);
    });
  }, []);

  const subtotal = cartSubtotal(items);
  const isStateFlatRate = shippingMode === "state_flat_rate";
  const selectedCity = cities.find((c) => c.slug === citySlug);
  const frete = delivery === "pickup"
    ? 0
    : isStateFlatRate
      ? shippingQuote?.frete_cents ?? null
      : selectedCity ? (subtotal >= FRETE_GRATIS_ACIMA ? 0 : selectedCity.frete_cents) : null;
  const total = frete !== null ? subtotal + frete : null;
  const outOfArea = citySlug === "__outro__";
  const canSubmit = lgpd && frete !== null && (isStateFlatRate ? !!shippingQuote?.ok : !!citySlug && !outOfArea);
  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalWeight = items.reduce((sum, item) => sum + (item.weight_grams ?? 0) * item.quantity, 0);
  const orderSummary = items
    .map((item) => `- ${item.name}${item.grade_name ? ` (${item.grade_name})` : ""}${item.size ? ` ${item.size}/${item.color}` : ""} x${item.quantity}`)
    .join("\n");
  const whatsappMessage = [
    "Olá! Vim pelo site e quero fechar um pedido com frete sob consulta.",
    "",
    "Itens:",
    orderSummary,
    "",
    `Subtotal: ${formatBRL(subtotal)}`,
    `Quantidade total: ${totalItemsCount}`,
    totalWeight > 0 ? `Peso estimado: ${(totalWeight / 1000).toFixed(2)} kg` : "Peso estimado: não informado",
    postalCode ? `CEP: ${postalCode}` : "",
    form.city || form.state ? `Destino: ${form.city}/${form.state}` : "",
  ].filter(Boolean).join("\n");
  const whatsappHref = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(whatsappMessage)}`;

  async function handleQuote() {
    setQuoteLoading(true);
    setError("");
    const quote = await fetchShippingQuote({
      postal_code: postalCode,
      delivery_method: delivery,
      subtotal_cents: subtotal,
      total_items_count: totalItemsCount,
      total_weight_grams: totalWeight,
    });
    setShippingQuote(quote);
    setQuoteLoading(false);

    if (!quote.ok) {
      setError(quote.message ?? "Não foi possível calcular o frete para este CEP.");
      return;
    }

    setForm((current) => ({
      ...current,
      street: quote.street ?? current.street,
      neighborhood: quote.neighborhood ?? current.neighborhood,
      city: quote.city ?? current.city,
      state: quote.state ?? current.state,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError("");

    const { ok, data } = await submitCheckout({
      customer: { name: form.name, whatsapp: form.whatsapp, email: form.email || undefined },
      delivery_method: delivery,
      delivery_address: delivery === "pickup"
        ? { city: isStateFlatRate ? form.city : selectedCity?.label, state: form.state, postal_code: postalCode, city_slug: citySlug }
        : isStateFlatRate
          ? { street: form.street, number: form.number, neighborhood: form.neighborhood, city: form.city, state: form.state, postal_code: postalCode }
          : { street: form.street, number: form.number, neighborhood: form.neighborhood, city: selectedCity?.label, city_slug: citySlug },
      notes: form.notes || undefined,
      consent_lgpd: true,
      items: items
        .filter((i) => i.product_id && i.sell_type && (i.sell_type === "grade" ? !!i.grade_id : !!i.variant_id))
        .map((i) => i.sell_type === "grade"
          ? { sell_type: "grade" as const, product_id: i.product_id, grade_id: i.grade_id!, quantity: i.quantity }
          : { sell_type: "unit" as const, product_id: i.product_id, variant_id: i.variant_id!, quantity: i.quantity }
        ),
    });

    if (!ok) {
      setError((data.message ?? "Erro ao processar pedido.") + (data.fields ? " — " + JSON.stringify(data.fields) : ""));
      setLoading(false);
      return;
    }

    clearCart();
    const url = pickRedirectUrl(data);
    if (url) window.location.href = url;
    else window.location.href = `/pedido/${data.order_id}?status=pending`;
  }

  function field(key: keyof typeof form, label: string, type = "text", placeholder = "") {
    return (
      <div className="field">
        <label>{label}</label>
        <input type={type} placeholder={placeholder} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      </div>
    );
  }

  if (items.length === 0) {
    return <div className="container" style={{ padding: "4rem 1.25rem", textAlign: "center" }}><p style={{ color: "var(--text-muted)" }}>Carrinho vazio.</p></div>;
  }

  return (
    <div className="container" style={{ padding: "2rem 1.25rem", maxWidth: 560 }}>
      <h1 style={{ marginBottom: "1.5rem" }}>Checkout</h1>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <h3 style={{ marginBottom: "0.25rem" }}>Seus dados</h3>
          {field("name", "Nome completo *")}
          {field("whatsapp", "WhatsApp *", "tel", "77999999999")}
          {field("email", "E-mail (opcional)", "email")}
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <h3 style={{ marginBottom: "0.25rem" }}>Entrega</h3>
          {isStateFlatRate ? (
            <>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {(["local_delivery", "pickup"] as const).map((opt) => (
                  <button key={opt} type="button" onClick={() => setDelivery(opt)} className="button"
                    style={{ flex: 1, background: delivery === opt ? "var(--brand)" : "var(--surface)", color: delivery === opt ? "#fff" : "var(--text)", border: "1px solid var(--line)" }}>
                    {opt === "local_delivery" ? "🚚 Entrega" : "🏪 Retirada"}
                  </button>
                ))}
              </div>
              <div className="field">
                <label>CEP *</label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input value={postalCode} onChange={(e) => { setPostalCode(e.target.value); setShippingQuote(null); }} placeholder="45000-000" />
                  <button type="button" className="button" onClick={handleQuote} disabled={quoteLoading || subtotal <= 0} style={{ whiteSpace: "nowrap" }}>
                    {quoteLoading ? "..." : "Calcular"}
                  </button>
                </div>
              </div>
              {shippingQuote?.ok && (
                <div className="form-feedback success">
                  {shippingQuote.city}/{shippingQuote.state} — frete {shippingQuote.frete_cents === 0 ? "grátis" : formatBRL(shippingQuote.frete_cents ?? 0)}
                  {shippingQuote.delivery_estimate ? ` · ${shippingQuote.delivery_estimate}` : ""}
                </div>
              )}
              {shippingQuote && !shippingQuote.ok && (
                <div>
                  <div className="form-feedback error" style={{ marginBottom: "0.75rem" }}>
                    {shippingQuote.message ?? "Frete automático indisponível para este pedido."}
                  </div>
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="button primary" style={{ display: "flex", background: "#25d366", color: "#000" }}>
                    💬 Enviar pedido no WhatsApp
                  </a>
                </div>
              )}
              {delivery === "local_delivery" && (
                <>
                  {field("street", "Rua *")}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    {field("number", "Número *")}
                    {field("neighborhood", "Bairro *")}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 90px", gap: "0.75rem" }}>
                    {field("city", "Cidade *")}
                    {field("state", "UF *")}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="field">
                <label>Sua cidade *</label>
                <select value={citySlug} onChange={(e) => setCitySlug(e.target.value)}>
                  <option value="">Selecione a cidade...</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.label} — {c.frete_cents === 0 ? "Grátis" : formatBRL(c.frete_cents)}</option>
                  ))}
                  <option value="__outro__">Outra cidade</option>
                </select>
              </div>

              {outOfArea && (
                <div>
                  <div className="form-feedback error" style={{ marginBottom: "0.75rem" }}>Sua cidade não está na área de entrega padrão.</div>
                  <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Olá! Vim pelo site e gostaria de fazer um pedido. Pode me ajudar?")}`} target="_blank" rel="noopener noreferrer" className="button primary" style={{ display: "flex", background: "#25d366", color: "#000" }}>
                    💬 Falar no WhatsApp
                  </a>
                </div>
              )}

              {selectedCity && !outOfArea && (
                <>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    {(["local_delivery", "pickup"] as const).map((opt) => (
                      <button key={opt} type="button" onClick={() => setDelivery(opt)} className="button"
                        style={{ flex: 1, background: delivery === opt ? "var(--brand)" : "var(--surface)", color: delivery === opt ? "#fff" : "var(--text)", border: "1px solid var(--line)" }}>
                        {opt === "local_delivery" ? "🚚 Entrega" : "🏪 Retirada"}
                      </button>
                    ))}
                  </div>
                  {delivery === "local_delivery" && (
                    <>
                      {field("street", "Rua *")}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                        {field("number", "Número *")}
                        {field("neighborhood", "Bairro *")}
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          )}

          {field("notes", "Observações (opcional)")}
        </div>

        {canSubmit && frete !== null && total !== null && (
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-muted)" }}>Subtotal</span><span>{formatBRL(subtotal)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-muted)" }}>Frete</span>
              <span>{frete === 0 ? <span style={{ color: "var(--brand)" }}>Grátis ✓</span> : formatBRL(frete)}</span>
            </div>
            {subtotal < FRETE_GRATIS_ACIMA && (
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Frete grátis acima de {formatBRL(FRETE_GRATIS_ACIMA)}</p>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--line)", paddingTop: "0.5rem", fontWeight: 700 }}>
              <span>Total</span>
              <span className="price" style={{ fontSize: "1.2rem" }}>{formatBRL(total)}</span>
            </div>
          </div>
        )}

        {(isStateFlatRate ? !!shippingQuote?.ok : selectedCity && !outOfArea) && (
          <label style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", cursor: "pointer", fontSize: "0.85rem", color: "var(--text-muted)" }}>
            <input type="checkbox" checked={lgpd} onChange={(e) => setLgpd(e.target.checked)} style={{ marginTop: 3 }} />
            Autorizo o uso dos meus dados para processamento deste pedido conforme a LGPD.
          </label>
        )}

        {error && <div className="form-feedback error">{error}</div>}

        {(isStateFlatRate ? !!shippingQuote?.ok : selectedCity && !outOfArea) && (
          <button type="submit" className="button primary" disabled={loading || !canSubmit} style={{ width: "100%", fontSize: "1rem", padding: "0.9rem" }}>
            {loading ? "Processando..." : `Pagar ${total !== null ? formatBRL(total) : ""} no Mercado Pago →`}
          </button>
        )}
      </form>
    </div>
  );
}
