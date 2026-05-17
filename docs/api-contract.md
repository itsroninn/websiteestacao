# Contrato de API — E-commerce Local MVP

Base URL:

```text
http://localhost:3000        (dev)
https://[DOMINIO_CLIENTE]    (prod)
```

## Produtos públicos

```http
GET /api/products
```

Resposta:

```json
{
  "ok": true,
  "products": [
    {
      "id": "uuid",
      "name": "Produto exemplo",
      "slug": "produto-exemplo",
      "description": "Texto",
      "price_cents": 4990,
      "image_url": null,
      "category": "Geral",
      "active": true,
      "track_stock": true,
      "stock_quantity": 10
    }
  ]
}
```

## Checkout

## Frete

O template suporta três modos:

```text
SHIPPING_MODE=local_city       # frete por cidade local
SHIPPING_MODE=state_flat_rate  # frete fixo por UF a partir do CEP
SHIPPING_MODE=manual_quote     # frete sob consulta
```

```http
GET /api/shipping/cities
```

Resposta:

```json
{
  "ok": true,
  "mode": "state_flat_rate",
  "cities": []
}
```

```http
POST /api/shipping/quote
Content-Type: application/json
```

Body para frete por CEP:

```json
{
  "postal_code": "45000-000",
  "delivery_method": "local_delivery",
  "subtotal_cents": 30000
}
```

Resposta:

```json
{
  "ok": true,
  "mode": "state_flat_rate",
  "frete_cents": 2500,
  "label": "Bahia",
  "postal_code": "45000-000",
  "street": "Rua A",
  "neighborhood": "Centro",
  "city": "Vitória da Conquista",
  "state": "BA",
  "delivery_estimate": "2 a 5 dias úteis"
}
```

Estados podem ter limite de quantidade automática via `max_items_count` na tabela `shipping_rates_by_state`.
Se o pedido passar do limite, a API retorna erro e o checkout mostra WhatsApp com resumo do pedido.

Resposta quando precisa combinar frete:

```json
{
  "ok": false,
  "mode": "state_flat_rate",
  "frete_cents": null,
  "city": "Vitória da Conquista",
  "state": "BA",
  "message": "Pedido acima do limite de itens para frete automático em Bahia.",
  "code": "LIMIT_EXCEEDED"
}
```

`weight_grams` existe como campo opcional de produto, mas o template não depende de peso real para funcionar. O controle padrão é por quantidade, porque a loja normalmente sabe o limite operacional por volume de pedido antes de ter peso exato por peça.

O checkout sempre recalcula o frete no backend. O front nunca deve enviar `delivery_fee_cents` como fonte de verdade.

```http
POST /api/checkout
Content-Type: application/json
```

Body:

```json
{
  "customer": {
    "name": "Cliente Teste",
    "email": "cliente@email.com",
    "whatsapp": "5577999999999"
  },
  "delivery_method": "local_delivery",
  "delivery_address": {
    "postal_code": "45000-000",
    "street": "Rua A",
    "number": "123",
    "neighborhood": "Centro",
    "city": "[CIDADE_CLIENTE]",
    "state": "BA"
  },
  "delivery_fee_cents": 1000,
  "notes": "Entregar depois das 14h",
  "consent_lgpd": true,
  "items": [
    {
      "product_id": "uuid-do-produto",
      "quantity": 2
    }
  ]
}
```

Resposta:

```json
{
  "ok": true,
  "order_id": "uuid",
  "total_cents": 10980,
  "preference_id": "123",
  "init_point": "https://www.mercadopago.com.br/checkout/v1/redirect...",
  "sandbox_init_point": "https://sandbox.mercadopago.com.br/checkout/v1/redirect..."
}
```

Redirecionar para `init_point` em produção ou `sandbox_init_point` em dev (`NEXT_PUBLIC_USE_SANDBOX=true`).

## Admin — Produtos

Header obrigatório em todas as rotas admin:

```http
Authorization: Bearer <ADMIN_API_TOKEN>
```

```http
POST   /api/products           ← criar produto
PATCH  /api/products/:id       ← atualizar produto
DELETE /api/products/:id       ← arquivar produto (active=false)
GET    /api/products?include_inactive=true ← listar todos (admin)
```

Campos do produto:

```json
{
  "name": "Camiseta Preta",
  "slug": "camiseta-preta",
  "description": "Camiseta 100% algodão",
  "price_cents": 7990,
  "image_url": "https://...",
  "category": "Roupas",
  "active": true,
  "track_stock": true,
  "stock_quantity": 20
}
```

## Admin — Pedidos

```http
GET    /api/orders             ← listar pedidos (max 100)
GET    /api/orders?status=paid ← filtrar por status
GET    /api/orders/:id         ← detalhe + itens
PATCH  /api/orders/:id         ← atualizar status/notas
```

Status aceitos:

```text
pending_payment, paid, preparing, ready, delivered, canceled, refunded, payment_failed
```

## Webhook Mercado Pago

```http
POST /api/webhooks/mercadopago
```

Chamado pelo Mercado Pago. Front nunca chama diretamente.
