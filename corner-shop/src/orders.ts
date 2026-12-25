import type { Queryable } from "./db.ts";

export interface Order {
  id: number;
  customer_id: number;
  total_cents: number;
  status: "paid" | "shipped" | "cancelled" | "refunded";
  payment_id: string;
  created_at: number;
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

/** Loads one order. Throws NotFoundError when it doesn't exist. */
export async function getOrder(db: Queryable, id: number): Promise<Order> {
  const { rows } = await db.query<Order>("SELECT * FROM orders WHERE id = $1", [id]);
  if (rows.length === 0) throw new NotFoundError(`Order ${id} not found`);
  return rows[0];
}

export async function createOrder(
  db: Queryable,
  customerId: number,
  lines: OrderLine[],
  paymentId: string,
  discountCents = 0,
): Promise<Order> {
  const total = subtotal(lines) - discountCents;
  const { rows } = await db.query<Order>(
    `INSERT INTO orders (customer_id, total_cents, payment_id, created_at)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [customerId, total, paymentId, Math.floor(Date.now() / 1000)],
  );
  return rows[0];
}
