import type { Queryable } from "../db.ts";

export interface LargestOrder {
  id: number;
  email: string;
  largestCents: number;
}

/** The largest order of each customer, in cents. 0 when they never ordered. */
export async function largestOrders(db: Queryable): Promise<LargestOrder[]> {
  const { rows: customers } = await db.query<{ id: number; email: string }>("SELECT id, email FROM customers ORDER BY id");
  const list: LargestOrder[] = [];
  for (const customer of customers) {
    const { rows } = await db.query<{ value: number | null }>(
      "SELECT MAX(total_cents) AS value FROM orders WHERE customer_id = $1",
      [customer.id],
    );
    list.push({ id: customer.id, email: customer.email, largestCents: Number(rows[0].value ?? 0) });
  }
  return list;
}
