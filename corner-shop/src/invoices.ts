import type { Queryable } from "./db.ts";
import { getOrder } from "./orders.ts";

export async function invoiceText(db: Queryable, orderId: number): Promise<string> {
  const order = await getOrder(db, orderId);
  const date = new Date(order.created_at * 1000).toISOString().slice(0, 10);
  const total = (order.total_cents / 100).toFixed(2);
  return [`Invoice for order ${order.id}`, `Date: ${date}`, `Total: EUR ${total}`].join("\n");
}
