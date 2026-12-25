import type { Queryable } from "../db.ts";

export interface OpenOrders {
  id: number;
  email: string;
  openOrders: number;
}

/** How many orders each customer still waits for. */
export async function openOrdersPerCustomer(db: Queryable): Promise<OpenOrders[]> {
  const { rows: customers } = await db.query<{ id: number; email: string }>("SELECT id, email FROM customers ORDER BY id");
  const list: OpenOrders[] = [];
  for (const customer of customers) {
    const { rows } = await db.query<{ value: number | null }>(
      "SELECT COUNT(*) AS value FROM orders WHERE customer_id = $1 AND status = 'paid'",
      [customer.id],
    );
    list.push({ id: customer.id, email: customer.email, openOrders: Number(rows[0].value ?? 0) });
  }
  return list;
}
