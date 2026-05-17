export const PEDIDO_MINIMO_CENTS = 15000;
export const FRETE_GRATIS_ACIMA_CENTS = 60000;
export const WHATSAPP_DONO = "5577991234567";

export type ShippingMode = "local_city" | "state_flat_rate" | "manual_quote";

export type ShippingQuote = {
  ok: boolean;
  mode: ShippingMode;
  frete_cents: number | null;
  label?: string;
  postal_code?: string;
  street?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  delivery_estimate?: string | null;
  message?: string;
  code?: "INVALID_CEP" | "OUT_OF_AREA" | "MIN_ORDER" | "LIMIT_EXCEEDED" | "MANUAL_QUOTE";
};

const FRETE_POR_CIDADE: Record<string, { label: string; cents: number }> = {
  "vitoria-da-conquista": { label: "Vitória da Conquista", cents: 0 },
  "barra-do-choca":       { label: "Barra do Choça",       cents: 800 },
  "planalto":             { label: "Planalto",             cents: 1200 },
  "ribeirao-do-largo":    { label: "Ribeirão do Largo",    cents: 1500 },
  "pirai-do-norte":       { label: "Piraí do Norte",       cents: 1500 },
  "macarani":             { label: "Macarani",             cents: 2000 },
  "encruzilhada":         { label: "Encruzilhada",         cents: 2000 },
  "pocoes":               { label: "Poções",               cents: 1800 },
  "itapetinga":           { label: "Itapetinga",           cents: 2200 },
};

const FRETE_POR_ESTADO_PADRAO: Record<string, { label: string; cents: number; delivery_estimate: string }> = {
  BA: { label: "Bahia", cents: 2500, delivery_estimate: "2 a 5 dias úteis" },
  SE: { label: "Sergipe", cents: 3500, delivery_estimate: "3 a 7 dias úteis" },
  AL: { label: "Alagoas", cents: 3500, delivery_estimate: "3 a 7 dias úteis" },
  PE: { label: "Pernambuco", cents: 3500, delivery_estimate: "3 a 7 dias úteis" },
  SP: { label: "São Paulo", cents: 4500, delivery_estimate: "5 a 10 dias úteis" },
  RJ: { label: "Rio de Janeiro", cents: 4500, delivery_estimate: "5 a 10 dias úteis" },
  MG: { label: "Minas Gerais", cents: 4500, delivery_estimate: "5 a 10 dias úteis" },
  ES: { label: "Espírito Santo", cents: 4500, delivery_estimate: "5 a 10 dias úteis" },
  PR: { label: "Paraná", cents: 5500, delivery_estimate: "6 a 12 dias úteis" },
  SC: { label: "Santa Catarina", cents: 5500, delivery_estimate: "6 a 12 dias úteis" },
  RS: { label: "Rio Grande do Sul", cents: 5500, delivery_estimate: "6 a 12 dias úteis" },
  GO: { label: "Goiás", cents: 5500, delivery_estimate: "6 a 12 dias úteis" },
  DF: { label: "Distrito Federal", cents: 5500, delivery_estimate: "6 a 12 dias úteis" },
  MT: { label: "Mato Grosso", cents: 6500, delivery_estimate: "7 a 14 dias úteis" },
  MS: { label: "Mato Grosso do Sul", cents: 6500, delivery_estimate: "7 a 14 dias úteis" },
};

export function getShippingMode(): ShippingMode {
  const mode = process.env.SHIPPING_MODE;
  if (mode === "state_flat_rate" || mode === "manual_quote") return mode;
  return "local_city";
}

export function getCidadesDisponiveis() {
  return Object.entries(FRETE_POR_CIDADE).map(([slug, c]) => ({
    slug,
    label: c.label,
    frete_cents: c.cents,
  }));
}

export function getFreteParaCidade(slug: string, subtotal_cents: number): number | null {
  const cidade = FRETE_POR_CIDADE[slug];
  if (!cidade) return null;
  if (subtotal_cents >= FRETE_GRATIS_ACIMA_CENTS) return 0;
  return cidade.cents;
}

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

async function getCepAddress(postalCode: string) {
  const cep = onlyDigits(postalCode);
  if (cep.length !== 8) return null;

  const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { next: { revalidate: 86400 } });
  if (!res.ok) return null;

  const data = await res.json() as {
    erro?: boolean;
    cep?: string;
    logradouro?: string;
    bairro?: string;
    localidade?: string;
    uf?: string;
  };

  if (data.erro || !data.uf || !data.localidade) return null;

  return {
    postal_code: data.cep ?? cep,
    street: data.logradouro ?? "",
    neighborhood: data.bairro ?? "",
    city: data.localidade,
    state: data.uf.toUpperCase(),
  };
}

async function getStateRate(uf: string) {
  const fallback = FRETE_POR_ESTADO_PADRAO[uf];

  try {
    const { getSupabaseAdmin } = await import("@/lib/supabase/admin");
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("shipping_rates_by_state")
      .select("uf,label,price_cents,delivery_estimate,min_order_cents,max_items_count,max_weight_grams,enabled")
      .eq("uf", uf)
      .maybeSingle();

    if (error || !data) return fallback;
    if (!data.enabled) return null;

    return {
      label: data.label as string,
      cents: data.price_cents as number,
      delivery_estimate: data.delivery_estimate as string,
      min_order_cents: data.min_order_cents as number | null,
      max_items_count: data.max_items_count as number | null,
      max_weight_grams: data.max_weight_grams as number | null,
    };
  } catch {
    return fallback;
  }
}

export async function getShippingQuote(input: {
  delivery_method?: "local_delivery" | "pickup";
  city_slug?: string;
  postal_code?: string;
  subtotal_cents: number;
  total_items_count?: number;
  total_weight_grams?: number;
}): Promise<ShippingQuote> {
  const mode = getShippingMode();

  if (input.delivery_method === "pickup") {
    return { ok: true, mode, frete_cents: 0, label: "Retirada na loja" };
  }

  if (mode === "manual_quote") {
    return {
      ok: false,
      mode,
      frete_cents: null,
      message: "Frete sob consulta. Finalize pelo WhatsApp.",
      code: "MANUAL_QUOTE",
    };
  }

  if (mode === "local_city") {
    const frete = getFreteParaCidade(input.city_slug ?? "", input.subtotal_cents);
    if (frete === null) {
      return { ok: false, mode, frete_cents: null, message: "Cidade fora da área de entrega.", code: "OUT_OF_AREA" };
    }
    const city = FRETE_POR_CIDADE[input.city_slug ?? ""];
    return { ok: true, mode, frete_cents: frete, label: city.label, city: city.label };
  }

  const address = await getCepAddress(input.postal_code ?? "");
  if (!address) {
    return { ok: false, mode, frete_cents: null, message: "CEP inválido ou não encontrado.", code: "INVALID_CEP" };
  }

  const rate = await getStateRate(address.state);
  if (!rate) {
    return {
      ok: false,
      mode,
      frete_cents: null,
      ...address,
      message: "Estado fora da área de entrega automática.",
      code: "OUT_OF_AREA",
    };
  }

  if ("min_order_cents" in rate && rate.min_order_cents && input.subtotal_cents < rate.min_order_cents) {
    return {
      ok: false,
      mode,
      frete_cents: null,
      ...address,
      message: `Pedido mínimo para ${rate.label}: R$ ${(rate.min_order_cents / 100).toFixed(2)}`,
      code: "MIN_ORDER",
    };
  }

  if ("max_items_count" in rate && rate.max_items_count && input.total_items_count && input.total_items_count > rate.max_items_count) {
    return {
      ok: false,
      mode,
      frete_cents: null,
      ...address,
      message: `Pedido acima do limite de itens para frete automático em ${rate.label}.`,
      code: "LIMIT_EXCEEDED",
    };
  }

  if ("max_weight_grams" in rate && rate.max_weight_grams && input.total_weight_grams && input.total_weight_grams > rate.max_weight_grams) {
    return {
      ok: false,
      mode,
      frete_cents: null,
      ...address,
      message: `Pedido acima do limite de peso para frete automático em ${rate.label}.`,
      code: "LIMIT_EXCEEDED",
    };
  }

  return {
    ok: true,
    mode,
    frete_cents: input.subtotal_cents >= FRETE_GRATIS_ACIMA_CENTS ? 0 : rate.cents,
    label: rate.label,
    delivery_estimate: rate.delivery_estimate,
    ...address,
  };
}
