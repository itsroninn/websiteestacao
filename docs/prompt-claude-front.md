# Prompt para Claude — Front Conquista Atacarejo

Cole este prompt inteiro num Claude novo com acesso à pasta do projeto.

---

```text
Crie o front-end de um MVP de e-commerce para Conquista Atacarejo
(atacarejo de alimentos, limpeza e higiene em Vitória da Conquista - BA).

Slogan: "Compre mais, gaste menos."
Instagram: @conquistaatacarejo
WhatsApp do dono: 5577991234567

## Regras obrigatórias

- Não implemente backend novo.
- Consuma exatamente os endpoints em docs/api-contract.md.
- Não invente campos. Não calcule total no front — usar total_cents da resposta.
- Nunca exponha SUPABASE_SERVICE_ROLE_KEY, MERCADO_PAGO_ACCESS_TOKEN ou ADMIN_API_TOKEN no client.
- Valores vêm em centavos. Dividir por 100. Formatar como "R$ 28,90".

## Stack

- Next.js App Router, TypeScript strict
- CSS puro (variáveis já em app/globals.css — não recriar)
- Sem Tailwind, sem bibliotecas de UI externas

## Identidade visual (já no globals.css)

- Cor primária: #e67e22 (laranja)
- Fonte display: Archivo Black
- Fonte texto: Space Grotesk
- Fundo: #0a0a0a
- Logo: iniciais "CA" em laranja sobre fundo escuro

## Telas a implementar

1. Catálogo (/) — grid por categoria, filtro, badge de unidade (kg/un/cx/pct/sc)
2. Produto (/produto/[slug]) — foto, descrição, preço, unidade, botão carrinho
3. Carrinho (/carrinho) — itens, subtotal, aviso pedido mínimo R$ 120,00
4. Checkout (/checkout):
   - Nome, whatsapp, email (opcional)
   - Dropdown de cidades (buscar de GET /api/shipping/cities)
   - Cidade fora da lista → botão WhatsApp, sem checkout MP
   - Endereço (oculto se retirada no local)
   - Observações + checkbox LGPD
   - Mostrar frete + total + badge "Frete grátis acima de R$ 500,00"
5. Redirect pós-checkout para Mercado Pago
6. Admin (/admin) — produtos e pedidos

## Regras do checkout

- POST /api/checkout com customer, delivery_method, delivery_address (incluir city_slug), items
- NÃO enviar delivery_fee_cents — back calcula e ignora o do front
- Redirecionar: sandbox_init_point se NEXT_PUBLIC_USE_SANDBOX=true, senão init_point

## Admin

- Authorization: Bearer process.env.NEXT_PUBLIC_ADMIN_TOKEN
- CRUD produtos (incluir campo unit e category)
- Listar e atualizar status de pedidos

## Antes de codar, leia

- SETUP.md
- docs/api-contract.md
- lib/ecommerce/shipping.ts

## Ao final

- Liste arquivos criados/alterados
- Como rodar: npm run dev
- Variáveis extras necessárias além do .env.example
```
