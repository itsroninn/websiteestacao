# AGENTS.md — E-commerce Supabase + Mercado Pago Template

Este é um template de backend pronto. Leia antes de qualquer coisa.

## Regra 1 — Leia o contrato antes de codar

Leia `docs/api-contract.md` antes de criar ou modificar qualquer route ou componente de front.
Nunca invente campos. O contrato é a fonte da verdade.

## Regra 2 — Separação de responsabilidades

**Back (Next.js API Routes):**
- Cria pedido e verifica estoque
- Cria preferência Mercado Pago
- Processa webhook e baixa estoque
- Autenticação admin via `Authorization: Bearer ADMIN_API_TOKEN`

**Front (Claude/sócio):**
- Lê `GET /api/products`
- Monta carrinho em localStorage
- Envia `POST /api/checkout`
- Redireciona para `init_point` (prod) ou `sandbox_init_point` (dev)
- Nunca calcula total — usa `total_cents` da resposta

## Regra 3 — Nunca exponha no client

- `SUPABASE_SERVICE_ROLE_KEY`
- `MERCADO_PAGO_ACCESS_TOKEN`
- `ADMIN_API_TOKEN`
- `MERCADO_PAGO_WEBHOOK_SECRET`

## Regra 4 — Arquivo de entrada para o front

Use `docs/prompt-claude-front.md` para gerar o front com Claude. Cole o conteúdo no Claude com o contexto do cliente.

## Regra 5 — Peça confirmação antes de editar

Antes de editar arquivos em `app/api/`, `lib/`, `supabase/`:
- Mostre o diff pretendido
- Peça confirmação
