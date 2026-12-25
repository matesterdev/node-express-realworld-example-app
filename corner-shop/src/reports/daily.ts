import type { Queryable } from "../db.ts";
import type { Order } from "../orders.ts";

/** Total sold per day, in cents. */
export async function dailyTotals(db: Queryable): Promise<Map<string, number>> {
  const { rows } = await db.query<Order>("SELECT * FROM orders");
  const totals = new Map<string, number>();
  for (const order of rows) {
    const key = new Date(Number(order.created_at) * 1000).toISOString().slice(0, 10);
    totals.set(key, (totals.get(key) ?? 0) + order.total_cents);
  }
  return totals;
}
