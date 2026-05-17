# [CLIENTE_NAME] — E-commerce Local MVP

Backend pronto: catálogo, checkout Mercado Pago, pedidos no Supabase, webhook de pagamento, painel admin simples.

## Stack

- Next.js API Routes (TypeScript strict)
- Supabase Postgres
- Mercado Pago Checkout Pro
- Admin: `Authorization: Bearer ADMIN_API_TOKEN`

## Como usar este template

1. Copie esta pasta para `WEBSITE [NOME DO CLIENTE]`
2. Renomeie `"name"` no `package.json`
3. Siga os passos abaixo

## Setup

### 1 — Instalar dependências

```bash
npm install
```

### 2 — Variáveis de ambiente

```bash
cp .env.example .env.local
```

Preencher em `.env.local`:

| Variável | Onde pegar |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API (secret) |
| `ADMIN_API_TOKEN` | Gerar: `openssl rand -hex 32` |
| `ADMIN_DASHBOARD_PASSWORD` | Senha do painel /admin |
| `MERCADO_PAGO_ACCESS_TOKEN` | MP Developers → Credenciais |
| `MERCADO_PAGO_WEBHOOK_SECRET` | MP Developers → Webhooks → Secret |
| `SHIPPING_MODE` | `local_city`, `state_flat_rate` ou `manual_quote` |
| `SITE_URL` | URL pública do deploy |
| `SITE_ORIGIN` | Mesmo que SITE_URL (para CORS) |

### 3 — Migration Supabase

Opção A — SQL Editor do Supabase:
- Abrir `supabase/migrations/001_create_ecommerce_mvp.sql`
- Copiar e colar no SQL Editor
- Executar

Opção B — CLI:
```bash
supabase db push
```

### 4 — Webhook Mercado Pago

No painel Mercado Pago Developers → Suas integrações → Webhooks:

```text
URL: https://seu-dominio.com/api/webhooks/mercadopago
Eventos: payment
```

Copiar o "Secret" gerado para `MERCADO_PAGO_WEBHOOK_SECRET`.

### 5 — Configurar frete

Modo local padrão:

```env
SHIPPING_MODE=local_city
```

Modo nacional simples por CEP/UF:

```env
SHIPPING_MODE=state_flat_rate
```

Nesse modo, o checkout consulta o CEP, identifica a UF e busca preço/prazo em `shipping_rates_by_state`.

Campos importantes:

- `price_cents`: valor fixo do frete para a UF.
- `delivery_estimate`: prazo exibido ao cliente.
- `max_items_count`: limite de itens para frete automático.
- `enabled`: se `false`, a UF cai para frete sob consulta.

Se o pedido passar do limite de itens ou a UF estiver desabilitada, o checkout mostra botão de WhatsApp com resumo do pedido para combinar envio.

`weight_grams` existe como campo opcional de produto, mas não é requisito do MVP porque o peso real das roupas normalmente não está cadastrado.

### 6 — Build de verificação

```bash
npm run build
```

Build deve passar sem erros. Se falhar, verificar TypeScript e env vars.

### 7 — Seed de produtos (opcional mas recomendado)

Edite `scripts/seed.ts` com os produtos reais do cliente, depois:

```bash
npx tsx scripts/seed.ts
```

Catálogo já aparece preenchido na primeira vez que o cliente abre o site.

## Próximo passo: front

1. Substituir `[CLIENTE_NAME]` em `app/layout.tsx` e `app/page.tsx`
2. Trocar `--brand` em `app/globals.css` pela cor primária do cliente
3. Passar `docs/prompt-claude-front.md` para o Claude com o contexto do cliente

## Antes do go-live

Seguir `docs/checklist-go-live.md` — 8 seções, não pular.

## Limites do MVP

- Sem login de cliente
- Sem emissão fiscal
- Sem integração com marketplace Mercado Livre
- Sem WhatsApp automático nativo (usar `OWNER_NOTIFICATION_WEBHOOK_URL` com Make/n8n/Zapier)
- Estoque baixa quando pagamento aprovado no webhook

## Referências MP

- Criar preferência: https://www.mercadopago.com.br/developers/en/reference/online-payments/checkout-pro/preferences/create-preference/post
- Webhooks: https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/payment-notifications
