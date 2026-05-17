const CART_KEY = "roupas_cart";

export type CartItem = {
  product_id: string;
  slug: string;
  name: string;
  image_url?: string;
  price_cents: number;
  weight_grams?: number;
  quantity: number;
  // unit sale
  variant_id?: string;
  size?: string;
  color?: string;
  // grade sale
  grade_id?: string;
  grade_name?: string;
  sell_type: "unit" | "grade";
};

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(CART_KEY) ?? "[]"); } catch { return []; }
}

function saveCart(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart-updated"));
}

export function addToCart(item: Omit<CartItem, "quantity">, qty = 1) {
  const cart = getCart();
  const key = item.sell_type === "grade"
    ? `${item.product_id}__grade__${item.grade_id}`
    : `${item.product_id}__${item.variant_id}`;
  const idx = cart.findIndex((i) => {
    const ikey = i.sell_type === "grade"
      ? `${i.product_id}__grade__${i.grade_id}`
      : `${i.product_id}__${i.variant_id}`;
    return ikey === key;
  });
  if (idx >= 0) cart[idx].quantity += qty;
  else cart.push({ ...item, quantity: qty });
  saveCart(cart);
}

export function updateQty(key: string, qty: number) {
  const cart = getCart();
  if (qty <= 0) saveCart(cart.filter((i) => cartKey(i) !== key));
  else saveCart(cart.map((i) => cartKey(i) === key ? { ...i, quantity: qty } : i));
}

export function removeFromCart(key: string) {
  saveCart(getCart().filter((i) => cartKey(i) !== key));
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
  window.dispatchEvent(new Event("cart-updated"));
}

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((s, i) => s + i.price_cents * i.quantity, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((s, i) => s + i.quantity, 0);
}

export function cartKey(item: CartItem): string {
  return item.sell_type === "grade"
    ? `${item.product_id}__grade__${item.grade_id}`
    : `${item.product_id}__${item.variant_id}`;
}
