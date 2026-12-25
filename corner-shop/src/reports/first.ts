import type { Queryable } from "../db.ts";

export interface FirstOrder {
  id: number;
  email: string;
  firstOrderAt: number;
}

/** When each customer ordered first, in unix seconds. 0 when they never did. */
export async function firstOrders(db: Queryable): Promise<FirstOrder[]> {
  const { rows: customers } = await db.query<{ id: number; email: string }>("SELECT id, email FROM customers ORDER BY id");
  const list: FirstOrder[] = [];
  for (const customer of customers) {
    const { rows } = await db.query<{ value: number | null }>(
      "SELECT MIN(created_at) AS value FROM orders WHERE customer_id = $1",
      [customer.id],
    );
    list.push({ id: customer.id, email: customer.email, firstOrderAt: Number(rows[0].value ?? 0) });
  }
  return list;
}
