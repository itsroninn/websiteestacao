const BASE = "";

export type ProductVariant = {
  id: string;
  product_id: string;
  size: string;
  color: string;
  price_cents: number | null;
  stock_quantity: number;
  active: boolean;
};

export type ProductGradeItem = {
  size: string;
  color: string;
  quantity: number;
};

export type ProductGrade = {
  id: string;
  product_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  items: ProductGradeItem[];
  active: boolean;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  image_url: string | null;
  category: string | null;
  sell_mode: "unit" | "grade" | "both";
  weight_grams?: number | null;
  active: boolean;
  variants?: ProductVariant[];
  grades?: ProductGrade[];
};

export type City = {
  slug: string;
  label: string;
  frete_cents: number;
};

export type ShippingMode = "local_city" | "state_flat_rate" | "manual_quote";

export type ShippingConfig = {
  mode: ShippingMode;
  cities: City[];
};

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
  code?: string;
};

export type OrderItem = {
  name: string;
  size: string | null;
  color: string | null;
  sell_type: string;
  quantity: number;
  unit_price_cents: number;
  total_cents: number;
};

export async function fetchCities(): Promise<City[]> {
  const res = await fetch(`${BASE}/api/shipping/cities`);
  const data = await res.json();
  return data.cities ?? [];
}

export async function fetchShippingConfig(): Promise<ShippingConfig> {
  const res = await fetch(`${BASE}/api/shipping/cities`);
  const data = await res.json();
  return { mode: data.mode ?? "local_city", cities: data.cities ?? [] };
}

export async function fetchShippingQuote(payload: {
  postal_code?: string;
  city_slug?: string;
  delivery_method?: "local_delivery" | "pickup";
  subtotal_cents: number;
  total_items_count?: number;
  total_weight_grams?: number;
}): Promise<ShippingQuote> {
  const res = await fetch(`${BASE}/api/shipping/quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function submitCheckout(payload: unknown) {
  const res = await fetch(`${BASE}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { ok: res.ok, data: await res.json() };
}

export function pickRedirectUrl(data: { init_point?: string; sandbox_init_point?: string }): string {
  const sandbox = process.env.NEXT_PUBLIC_USE_SANDBOX === "true";
  return (sandbox ? data.sandbox_init_point : data.init_point) ?? data.init_point ?? "";
}

export async function adminFetch(path: string, options?: RequestInit) {
  const token = typeof window !== "undefined" ? sessionStorage.getItem("admin_token") : "";
  return fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      ...(options?.headers ?? {}),
    },
  });
}
