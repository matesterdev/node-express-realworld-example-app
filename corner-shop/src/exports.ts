export interface ExportRow {
  orderId: number;
  totalCents: number;
  refundCents: number | null;
}

/** One line per order for the accountant. */
export function exportLines(rows: ExportRow[]): string {
  return rows.map((row) => [row.orderId, row.refundCents ?? "", row.totalCents].join(";")).join("\n");
}
