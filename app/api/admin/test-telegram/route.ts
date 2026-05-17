import { NextRequest } from "next/server";
import { json, requireAdmin } from "@/lib/ecommerce/http";

export async function POST(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return json({ ok: false, message: "TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID não configurado." }, 400);

  const text = [
    `🛍 *Teste de notificação!*`,
    ``,
    `👤 Cliente Teste`,
    `📱 77999999999`,
    `📍 Rua Teste, 123 — Centro, Barreiras`,
    ``,
    `*Itens:*`,
    `  • Camiseta Básica (P · Preto) ×2 — R$ 79,80`,
    ``,
    `💰 *Total: R$ 79,80*`,
    ``,
    `✅ Telegram configurado com sucesso!`,
  ].join("\n");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown" }),
  });

  const data = await res.json();
  if (!data.ok) return json({ ok: false, message: data.description ?? "Erro Telegram." }, 500);
  return json({ ok: true, message: "Mensagem enviada!" });
}
