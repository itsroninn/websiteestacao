import { z } from "zod";

export const productInputSchema = z.object({
  name: z.string().min(2).max(140),
  slug: z.string().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(2000).optional().nullable(),
  price_cents: z.coerce.number().int().min(0),
  image_url: z.string().url().optional().nullable(),
  category: z.string().max(80).optional().nullable(),
  active: z.boolean().optional(),
  track_stock: z.boolean().optional(),
  stock_quantity: z.coerce.number().int().min(0).optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().min(2).max(120),
    email: z.string().email().optional().or(z.literal("")),
    whatsapp: z.string().min(8).max(24)
  }),
  delivery_method: z.enum(["local_delivery", "pickup"]).default("local_delivery"),
  delivery_address: z.record(z.string(), z.unknown()).default({}),
  delivery_fee_cents: z.coerce.number().int().min(0).default(0),
  notes: z.string().max(1000).optional(),
  consent_lgpd: z.literal(true),
  items: z.array(z.object({
    product_id: z.string().uuid(),
    quantity: z.coerce.number().int().min(1).max(99)
  })).min(1).max(50),
  metadata: z.record(z.string(), z.unknown()).optional()
});
