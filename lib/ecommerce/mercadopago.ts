import crypto from "node:crypto";

type PreferenceItem = {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
  currency_id: "BRL";
};

type PreferencePayload = {
  external_reference: string;
  notification_url: string;
  items: PreferenceItem[];
  payer: {
    name: string;
    email?: string;
    phone?: { number: string };
  };
  back_urls: {
    success: string;
    pending: string;
    failure: string;
  };
  auto_return?: "approved";
};

export async function createMercadoPagoPreference(payload: PreferencePayload) {
  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  if (!accessToken) throw new Error("Missing MERCADO_PAGO_ACCESS_TOKEN");

  const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Mercado Pago preference failed: ${JSON.stringify(data)}`);
  }

  return data as {
    id: string;
    init_point?: string;
    sandbox_init_point?: string;
  };
}

export async function getMercadoPagoPayment(paymentId: string) {
  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  if (!accessToken) throw new Error("Missing MERCADO_PAGO_ACCESS_TOKEN");

  const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { "Authorization": `Bearer ${accessToken}` }
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Mercado Pago payment fetch failed: ${JSON.stringify(data)}`);
  }

  return data as {
    id: number;
    status: string;
    status_detail?: string;
    external_reference?: string;
  };
}

export function verifyMercadoPagoSignature(args: {
  dataId: string;
  xRequestId: string;
  xSignature: string;
  secret: string;
}) {
  const parts = Object.fromEntries(
    args.xSignature.split(",").map((part) => {
      const [key, value] = part.split("=");
      return [key?.trim(), value?.trim()];
    })
  );

  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const manifest = `id:${args.dataId};request-id:${args.xRequestId};ts:${ts};`;
  const expected = crypto
    .createHmac("sha256", args.secret)
    .update(manifest)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(v1);
  if (expectedBuffer.length !== receivedBuffer.length) return false;

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function mapPaymentStatus(status: string) {
  if (status === "approved") return "paid";
  if (status === "rejected") return "payment_failed";
  if (status === "cancelled") return "canceled";
  if (status === "refunded" || status === "charged_back") return "refunded";
  return "pending_payment";
}
