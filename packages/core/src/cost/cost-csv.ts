import type { CostEstimate } from "./cost-model";

function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[\s]*[=+@-]/.test(text) && !/^[\s]*-?\d+(\.\d+)?$/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

/** Serialize a cost estimate as spreadsheet-safe UTF-8 CSV with CRLF row endings. */
export function serializeCostEstimateCsv(estimate: CostEstimate): string {
  const rows: (string | number)[][] = [
    ["InfraSim cost estimate"],
    ["Currency", estimate.currency],
    ["Monthly hours", estimate.monthlyHours],
    ["Recurring monthly", estimate.recurringMonthly],
    ["One-time costs", estimate.oneTime],
    ["First month total", estimate.firstMonthTotal],
    ["Annual recurring", estimate.annualRecurring],
    ["First year total", estimate.firstYearTotal],
    [],
    ["Resource", "Category", "Quantity", "Unit rate", "Interval", "Monthly equivalent", "Annual recurring"]
  ];

  for (const item of estimate.items) {
    rows.push([
      item.name,
      item.category,
      item.quantity,
      item.unitRate,
      item.interval,
      item.monthlyCost,
      item.annualCost
    ]);
  }

  return rows.map(row => row.map(value => csvCell(value ?? "")).join(",")).join("\r\n") + "\r\n";
}
