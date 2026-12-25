import type { Queryable } from "../db.ts";

export interface CustomerRow {
  id: number;
  email: string;
  orders: number;
  spentCents: number;
}

/** Every customer with their order count and what they spent, for the staff page. */
export async function customerList(db: Queryable): Promise<CustomerRow[]> {
  const { rows: customers } = await db.query<{ id: number; email: string }>("SELECT id, email FROM customers ORDER BY id");
  const list: CustomerRow[] = [];
  for (const customer of customers) {
    const { rows: orders } = await db.query<{ total_cents: number }>(
      "SELECT total_cents FROM orders WHERE customer_id = $1",
      [customer.id],
    );
    const spentCents = orders.reduce((sum, order) => sum + order.total_cents, 0);
    list.push({ id: customer.id, email: customer.email, orders: orders.length, spentCents });
  }
  return list;
}
