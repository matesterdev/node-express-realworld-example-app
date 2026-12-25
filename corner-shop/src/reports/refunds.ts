import type { Queryable } from "../db.ts";

export interface Refunded {
  id: number;
  email: string;
  refundedCents: number;
}

/** How much each customer got back, in cents. */
export async function refundsPerCustomer(db: Queryable): Promise<Refunded[]> {
  const { rows: customers } = await db.query<{ id: number; email: string }>("SELECT id, email FROM customers ORDER BY id");
  const list: Refunded[] = [];
  for (const customer of customers) {
    const { rows } = await db.query<{ value: number | null }>(
      "SELECT SUM(total_cents) AS value FROM orders WHERE customer_id = $1 AND status = 'refunded'",
      [customer.id],
    );
    list.push({ id: customer.id, email: customer.email, refundedCents: Number(rows[0].value ?? 0) });
  }
  return list;
}
