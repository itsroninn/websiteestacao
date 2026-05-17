# Checklist Go-Live — E-commerce Supabase + Mercado Pago

Execute em ordem. Não pule etapa.

---

## 1 — Ambiente de produção

- [ ] `.env.local` (ou variáveis no Vercel/Netlify) com valores de produção
- [ ] `NEXT_PUBLIC_USE_SANDBOX=false` — **obrigatório**, senão redireciona pra sandbox em prod
- [ ] `MERCADO_PAGO_ACCESS_TOKEN` trocado de `TEST-...` para `APP_USR-...`
- [ ] `SITE_URL` apontando para o domínio real (ex: `https://loja.cliente.com.br`)
- [ ] `SITE_ORIGIN` igual ao `SITE_URL`
- [ ] `ADMIN_API_TOKEN` é forte? (mínimo 32 chars aleatórios — `openssl rand -hex 32`)
- [ ] `ADMIN_DASHBOARD_PASSWORD` é forte?

---

## 2 — Supabase

- [ ] Migration rodada no projeto de produção (não no projeto de teste)
- [ ] RLS ativo nas 4 tabelas — conferir em Table Editor → cada tabela → RLS enabled
- [ ] Policy `public can read active products` existe em `products`
- [ ] Testar insert manual em `products` via SQL Editor para confirmar que funciona

---

## 3 — Mercado Pago

- [ ] Webhook configurado no painel MP apontando para URL de produção:
  ```
  https://[DOMINIO]/api/webhooks/mercadopago
  ```
- [ ] Evento `payment` marcado no webhook
- [ ] `MERCADO_PAGO_WEBHOOK_SECRET` no `.env` igual ao Secret gerado no painel MP
- [ ] Conta MP do cliente está em modo produção (não sandbox)

---

## 4 — Deploy

- [ ] `npm run build` passa sem erro localmente antes de fazer deploy
- [ ] Variáveis de ambiente configuradas no painel do host (Vercel/Netlify), não só no `.env.local`
- [ ] Deploy realizado e URL de produção acessível
- [ ] HTTPS ativo (Vercel e Netlify fazem isso automaticamente)

---

## 5 — Domínio

- [ ] DNS apontando para o host (A record ou CNAME)
- [ ] `www` redireciona para raiz (ou vice-versa) — configurar no host
- [ ] Certificado SSL ativo — conferir cadeado no browser

---

## 6 — Teste de pagamento real

- [ ] Adicionar produto ao carrinho
- [ ] Preencher checkout com dados reais
- [ ] Clicar em finalizar → redirecionou para Mercado Pago (não sandbox)?
- [ ] Pagar com Pix real (valor mínimo R$ 1,00)
- [ ] Pedido apareceu com status `paid` no banco após pagamento?
- [ ] Estoque do produto diminuiu após pagamento?
- [ ] Dono recebeu notificação? (se `OWNER_NOTIFICATION_WEBHOOK_URL` configurado)

---

## 7 — Admin

- [ ] `/admin` abre e pede senha
- [ ] Produto criado via admin aparece no catálogo
- [ ] Status de pedido atualizado via admin salva no banco

---

## 8 — Mobile

- [ ] Catálogo legível no celular
- [ ] Checkout usável no celular (campos não cortados, botão visível)
- [ ] Redirect pro MP funciona no browser mobile

---

## Rollback rápido

Se algo quebrar em produção:

1. Trocar `NEXT_PUBLIC_USE_SANDBOX=true` → pagamentos param de processar (seguro)
2. Reverter deploy no Vercel/Netlify (botão na dashboard)
3. Investigar logs no Vercel Functions ou Supabase Edge Logs
