import { json, optionsResponse } from "@/lib/ecommerce/http";
import { getCidadesDisponiveis, getShippingMode } from "@/lib/ecommerce/shipping";

export function OPTIONS() {
  return optionsResponse();
}

export function GET() {
  return json({ ok: true, mode: getShippingMode(), cities: getCidadesDisponiveis() });
}
