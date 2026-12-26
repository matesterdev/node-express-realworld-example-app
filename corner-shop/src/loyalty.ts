import type { Express } from "express";
import { pool, type Queryable } from "./db.ts";
import type { Order } from "./orders.ts";

const CENTS_PER_EURO = 100;

// Prices are stored in cents, points in whole numbers.
// The tables are in loyalty.sql.

/**
 * Loyalty points for regular customers.
 *
 * - Points are whole numbers and never expire.
 * - A customer has one account, made the first time they earn a point.
 * - Vouchers are printed at the till.
 */

/** Customers earn 1 point for every whole euro they spend. */
export function pointsFor(order: Order): number {
  return Math.floor(order.total_cents / CENTS_PER_EURO);
}

export async function balanceOf(db: Queryable, customerId: number): Promise<number> {
  const { rows } = await db.query<{ points: number }>(
    "SELECT points FROM loyalty_accounts WHERE customer_id = $1",
    [customerId],
  );
  return rows[0]?.points ?? 0;
}

/** Takes points off an account and gives the customer a voucher worth 1 cent a point. */
export async function redeem(db: Queryable, customerId: number, points: number) {
  const balance = await balanceOf(db, customerId);
  if (points > balance) throw new Error("Not enough points");
  await db.query("UPDATE loyalty_accounts SET points = $1 WHERE customer_id = $2", [
    balance - points,
    customerId,
  ]);
  return { voucherCents: points };
}

/** Every member with their balance, for the staff page. */
export async function members(db: Queryable) {
  const { rows } = await db.query<{ customer_id: number }>(
    "SELECT customer_id FROM loyalty_accounts",
  );
  const list = [];
  for (const row of rows) {
    list.push({ customerId: row.customer_id, points: await balanceOf(db, row.customer_id) });
  }
  return list;
}

export function loyaltyRoutes(app: Express): void {
  app.post("/customers/:id/points/redeem", async (request, response) => {
    const voucher = await redeem(pool, Number(request.params.id), request.body.points);
    response.json(voucher);
  });

  app.get("/loyalty/members", async (request, response) => {
    if (!request.customer.is_staff) {
      response.status(403).json({ error: "Staff only" });
      return;
    }
    response.json(await members(pool));
  });
}
