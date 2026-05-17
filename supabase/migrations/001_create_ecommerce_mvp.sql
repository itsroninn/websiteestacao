create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  slug text not null unique,
  description text,
  price_cents integer not null check (price_cents >= 0),
  image_url text,
  category text,
  weight_grams integer not null default 0 check (weight_grams >= 0),
  active boolean not null default true,
  track_stock boolean not null default true,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  customer_name text not null,
  customer_email text,
  customer_whatsapp text not null,
  delivery_method text not null default 'local_delivery',
  delivery_address jsonb not null default '{}'::jsonb,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  delivery_fee_cents integer not null default 0 check (delivery_fee_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  status text not null default 'pending_payment',
  payment_provider text not null default 'mercado_pago',
  mp_preference_id text,
  mp_payment_id text,
  mp_status text,
  mp_status_detail text,
  notes text,
  consent_lgpd boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  constraint orders_status_check check (
    status in ('pending_payment','paid','preparing','ready','delivered','canceled','refunded','payment_failed')
  ),
  constraint orders_delivery_method_check check (
    delivery_method in ('local_delivery','pickup')
  ),
  constraint orders_lgpd_check check (consent_lgpd is true)
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  provider text not null default 'mercado_pago',
  event_id text,
  event_type text,
  action text,
  payment_id text,
  order_id uuid references public.orders(id) on delete set null,
  payload jsonb not null default '{}'::jsonb
);

create table if not exists public.shipping_rates_by_state (
  uf char(2) primary key,
  label text not null,
  price_cents integer not null check (price_cents >= 0),
  delivery_estimate text,
  min_order_cents integer check (min_order_cents is null or min_order_cents >= 0),
  max_items_count integer check (max_items_count is null or max_items_count > 0),
  max_weight_grams integer check (max_weight_grams is null or max_weight_grams > 0),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists products_active_idx on public.products(active);
create index if not exists products_slug_idx on public.products(slug);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists payment_events_payment_id_idx on public.payment_events(payment_id);
create index if not exists shipping_rates_by_state_enabled_idx on public.shipping_rates_by_state(enabled);

create or replace function public.decrement_product_stock(
  product_id_input uuid,
  quantity_input integer
)
returns void
language plpgsql
as $$
begin
  update public.products
  set
    stock_quantity = greatest(stock_quantity - quantity_input, 0),
    updated_at = now()
  where id = product_id_input
    and track_stock is true;
end;
$$;

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_events enable row level security;
alter table public.shipping_rates_by_state enable row level security;

grant select on public.products to anon, authenticated;
grant select on public.shipping_rates_by_state to anon, authenticated;

drop policy if exists "public can read active products" on public.products;
create policy "public can read active products"
on public.products
for select
to anon, authenticated
using (active is true);

drop policy if exists "public can read enabled shipping rates" on public.shipping_rates_by_state;
create policy "public can read enabled shipping rates"
on public.shipping_rates_by_state
for select
to anon, authenticated
using (enabled is true);

insert into public.shipping_rates_by_state (uf, label, price_cents, delivery_estimate, min_order_cents, max_items_count, max_weight_grams, enabled)
values
  ('BA', 'Bahia', 2500, '2 a 5 dias úteis', null, 80, null, true),
  ('SE', 'Sergipe', 3500, '3 a 7 dias úteis', null, 60, null, true),
  ('AL', 'Alagoas', 3500, '3 a 7 dias úteis', null, 60, null, true),
  ('PE', 'Pernambuco', 3500, '3 a 7 dias úteis', null, 60, null, true),
  ('SP', 'São Paulo', 4500, '5 a 10 dias úteis', null, 50, null, true),
  ('RJ', 'Rio de Janeiro', 4500, '5 a 10 dias úteis', null, 50, null, true),
  ('MG', 'Minas Gerais', 4500, '5 a 10 dias úteis', null, 50, null, true),
  ('ES', 'Espírito Santo', 4500, '5 a 10 dias úteis', null, 50, null, true),
  ('PR', 'Paraná', 5500, '6 a 12 dias úteis', null, 40, null, true),
  ('SC', 'Santa Catarina', 5500, '6 a 12 dias úteis', null, 40, null, true),
  ('RS', 'Rio Grande do Sul', 5500, '6 a 12 dias úteis', null, 40, null, true),
  ('GO', 'Goiás', 5500, '6 a 12 dias úteis', null, 40, null, true),
  ('DF', 'Distrito Federal', 5500, '6 a 12 dias úteis', null, 40, null, true),
  ('MT', 'Mato Grosso', 6500, '7 a 14 dias úteis', null, 30, null, true),
  ('MS', 'Mato Grosso do Sul', 6500, '7 a 14 dias úteis', null, 30, null, true),
  ('AC', 'Acre', 0, 'Sob consulta', null, null, null, false),
  ('AM', 'Amazonas', 0, 'Sob consulta', null, null, null, false),
  ('AP', 'Amapá', 0, 'Sob consulta', null, null, null, false),
  ('CE', 'Ceará', 0, 'Sob consulta', null, null, null, false),
  ('MA', 'Maranhão', 0, 'Sob consulta', null, null, null, false),
  ('PA', 'Pará', 0, 'Sob consulta', null, null, null, false),
  ('PB', 'Paraíba', 0, 'Sob consulta', null, null, null, false),
  ('PI', 'Piauí', 0, 'Sob consulta', null, null, null, false),
  ('RN', 'Rio Grande do Norte', 0, 'Sob consulta', null, null, null, false),
  ('RO', 'Rondônia', 0, 'Sob consulta', null, null, null, false),
  ('RR', 'Roraima', 0, 'Sob consulta', null, null, null, false),
  ('TO', 'Tocantins', 0, 'Sob consulta', null, null, null, false)
on conflict (uf) do nothing;

-- Substituir pelo primeiro produto real da loja
insert into public.products (name, slug, description, price_cents, category, stock_quantity, image_url)
values
  ('Produto exemplo', 'produto-exemplo', 'Troque este item pelo primeiro produto real da loja.', 4990, 'Geral', 10, null)
on conflict (slug) do nothing;
