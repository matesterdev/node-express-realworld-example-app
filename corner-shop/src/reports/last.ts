import type { Queryable } from "../db.ts";

export interface LastOrder {
  id: number;
  email: string;
  lastOrderAt: number;
}

/** When each customer ordered last, in unix seconds. 0 when they never did. */
export async function lastOrders(db: Queryable): Promise<LastOrder[]> {
  const { rows: customers } = await db.query<{ id: number; email: string }>("SELECT id, email FROM customers ORDER BY id");
  const list: LastOrder[] = [];
  for (const customer of customers) {
    const { rows } = await db.query<{ value: number | null }>(
      "SELECT MAX(created_at) AS value FROM orders WHERE customer_id = $1",
      [customer.id],
    );
    list.push({ id: customer.id, email: customer.email, lastOrderAt: Number(rows[0].value ?? 0) });
  }
  return list;
}
