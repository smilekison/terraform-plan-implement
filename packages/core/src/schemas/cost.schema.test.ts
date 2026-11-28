import { describe, expect, it } from "vitest";
import { CostEstimateRequestSchema } from "./cost.schema";

const validRequest = {
  currency: "EUR",
  items: [
    { id: "compute", name: "Compute", category: "compute", quantity: 2, unitRate: 0.12, interval: "hourly" as const },
    { id: "setup", name: "Setup", category: "services", quantity: 1, unitRate: 250, interval: "one-time" as const }
  ]
};

describe("cost estimate request schema", () => {
  it("accepts a valid cost estimate request", () => {
    expect(CostEstimateRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it("rejects duplicate line item IDs", () => {
    expect(CostEstimateRequestSchema.safeParse({
      ...validRequest,
      items: [validRequest.items[0], { ...validRequest.items[0], name: "Duplicate" }]
    }).success).toBe(false);
  });

  it("rejects unsupported intervals and malformed currency codes", () => {
    expect(CostEstimateRequestSchema.safeParse({ ...validRequest, currency: "eur" }).success).toBe(false);
    expect(CostEstimateRequestSchema.safeParse({
      ...validRequest,
      items: [{ ...validRequest.items[0], interval: "daily" }]
    }).success).toBe(false);
  });

  it("enforces item bounds and usage factor limits", () => {
    expect(CostEstimateRequestSchema.safeParse({
      ...validRequest,
      items: [{ ...validRequest.items[0], usageFactor: 1.5 }]
    }).success).toBe(false);
    expect(CostEstimateRequestSchema.safeParse({
      ...validRequest,
      items: Array.from({ length: 1001 }, (_, index) => ({ ...validRequest.items[0], id: String(index) }))
    }).success).toBe(false);
  });
});
