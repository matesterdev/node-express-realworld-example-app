import type { Queryable } from "./db.ts";
import type { Payments } from "./payments.ts";

// Average order value, shown on the staff page.
export const averageCents = (totals: number[]) => totals.reduce((a, b) => a + b) / totals.length;

export interface Order {
  id: number;
  customer_id: number;
  total_cents: number;
  status: "paid" | "shipped" | "refunded";
  payment_id: string;
  created_at: number;
  coupon_code: string | null;
  discount_cents: number;
}

export interface OrderLine {
  name: string;
  unit_cents: number;
  quantity: number;
}

export class NotFoundError extends Error {}

export function subtotal(lines: OrderLine[]): number {
  return lines.reduce((sum, line) => sum + line.unit_cents * line.quantity, 0);
}

/** Loads one order, or null when it doesn't exist. */
export async function getOrder(db: Queryable, id: number): Promise<Order | null> {
  const { rows } = await db.query<Order>("SELECT * FROM orders WHERE id = $1", [id]);
  return rows[0] ?? null;
}

const PAGE_SIZE = 20;

/** One page of a customer's orders, newest first. Pages start at 1. */
export async function listOrders(db: Queryable, customerId: number, page: number): Promise<Order[]> {
  const { rows } = await db.query<Order>(
    "SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3",
    [customerId, PAGE_SIZE, page * PAGE_SIZE],
  );
  return rows;
}

export async function createOrder(
  db: Queryable,
  customerId: number,
  lines: OrderLine[],
  paymentId: string,
  coupon: { code: string; discountCents: number } | null = null,
): Promise<Order> {
  const discount = coupon?.discountCents ?? 0;
  const total = subtotal(lines) - discount;
  const { rows } = await db.query<Order>(
    `INSERT INTO orders (customer_id, total_cents, payment_id, created_at, coupon_code, discount_cents)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [customerId, total, paymentId, Math.floor(Date.now() / 1000), coupon?.code ?? null, discount],
  );
  return rows[0];
}

/** Gives money back for an order, in full or in part. */
export async function refundOrder(
  db: Queryable,
  payments: Payments,
  order: Order,
  amountCents: number = order.total_cents,
): Promise<void> {
  await payments.refund(order.payment_id, amountCents);
  await db.query("UPDATE orders SET status = 'refunded' WHERE id = $1", [order.id]);
}
