import { describe, expect, it } from "vitest";
import { estimateInfrastructureCost } from "./cost-model";
import { serializeCostEstimateCsv } from "./cost-csv";

describe("cost estimate CSV export", () => {
  it("exports summary and line items with spreadsheet-friendly row endings", () => {
    const estimate = estimateInfrastructureCost({
      currency: "EUR",
      items: [{ id: "vm", name: "App VM", category: "Compute", quantity: 2, unitRate: 0.1, interval: "hourly" }]
    });
    const csv = serializeCostEstimateCsv(estimate);

    expect(csv).toContain('"Currency","EUR"');
    expect(csv).toContain('"Resource","Category","Quantity"');
    expect(csv).toContain('"App VM","Compute","2","0.1","hourly"');
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("escapes commas and quotes in labels", () => {
    const estimate = estimateInfrastructureCost({
      currency: "USD",
      items: [{ id: "db", name: 'Database, "primary"', category: "Data, storage", quantity: 1, unitRate: 10, interval: "monthly" }]
    });
    expect(serializeCostEstimateCsv(estimate)).toContain('"Database, ""primary"""');
  });

  it("neutralizes spreadsheet formula injection in user-controlled labels", () => {
    const estimate = estimateInfrastructureCost({
      currency: "USD",
      items: [{ id: "unsafe", name: '=HYPERLINK("https://bad.example")', category: "+SUM(A1:A2)", quantity: 1, unitRate: 1, interval: "monthly" }]
    });
    const csv = serializeCostEstimateCsv(estimate);
    expect(csv).toContain('"\'=HYPERLINK(""https://bad.example"")"');
    expect(csv).toContain('"\'+SUM(A1:A2)"');
  });
});
