import type { CsvRecord } from "../repositories/csvRepository.js";

const n = (value: string | undefined): number => {
  const parsed = Number(value ?? "");
  return Number.isFinite(parsed) ? parsed : 0;
};

export function sumPerformance(rows: CsvRecord[]) {
  const views = rows.reduce((sum, row) => sum + n(row.views), 0);
  const clicks = rows.reduce((sum, row) => sum + n(row.clicks), 0);
  const orders = rows.reduce((sum, row) => sum + n(row.affiliate_orders), 0);
  const commission = rows.reduce((sum, row) => sum + n(row.commission), 0);

  return {
    views,
    clicks,
    orders,
    commission,
    ctr: views > 0 ? clicks / views : 0,
    conversionRate: clicks > 0 ? orders / clicks : 0,
    commissionPer1000Views: views > 0 ? (commission / views) * 1000 : 0
  };
}

export function commissionBy(rows: CsvRecord[], key: string) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const id = row[key] || "unknown";
    totals.set(id, (totals.get(id) ?? 0) + n(row.commission));
  }
  return Array.from(totals.entries()).map(([id, commission]) => ({ id, commission }));
}
