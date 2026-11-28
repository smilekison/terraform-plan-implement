import { z } from "zod";

const CostLineItemSchema = z.object({
  id: z.string().trim().min(1).max(128),
  name: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80),
  quantity: z.number().finite().min(0).max(1_000_000),
  unitRate: z.number().finite().min(0).max(1_000_000_000),
  interval: z.enum(["hourly", "monthly", "one-time"]),
  usageFactor: z.number().finite().min(0).max(1).optional()
});

export const CostEstimateRequestSchema = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/, "Currency must be a three-letter uppercase code."),
  monthlyHours: z.number().finite().positive().max(744).optional(),
  items: z.array(CostLineItemSchema).max(1000)
}).superRefine((input, context) => {
  const ids = new Set<string>();
  input.items.forEach((item, index) => {
    if (ids.has(item.id)) {
      context.addIssue({
        code: "custom",
        path: ["items", index, "id"],
        message: "Cost line item IDs must be unique."
      });
    }
    ids.add(item.id);
  });
});

export type CostEstimateRequest = z.infer<typeof CostEstimateRequestSchema>;
