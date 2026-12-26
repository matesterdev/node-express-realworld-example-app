import type { Express } from "express";
import { pool, type Queryable } from "./db.ts";
import { getOrder, NotFoundError, type Order } from "./orders.ts";
import { payments } from "./payments.ts";

/**
 * Returns are open for every order, from the till and from the website.
 * The money goes back to the card that paid.
 * Staff see all returns on one page.
 *
 * Only the customer who placed the order, or staff, can return it.
 * Every return is for the whole order.
 * There is no fee.
 */
const RETURN_DAYS = 30;

/** Customers can send an order back within 30 days. */
export function canReturn(order: Order): boolean {
  const age = Math.floor(Date.now() / 1000) - Number(order.created_at);
  return age <= RETURN_DAYS * 24 * 60 * 60;
}

/** Gives the money back and marks the order as refunded. */
export async function returnOrder(db: Queryable, orderId: number): Promise<Order> {
  const order = await getOrder(db, orderId);
  if (!canReturn(order)) throw new Error("Too late to return this order");
  await payments.refund(order.payment_id, order.total_cents);
  await db.query("UPDATE orders SET status = 'refunded' WHERE id = $1", [orderId]);
  return { ...order, status: "refunded" };
}

/** Money given back per year, in cents, for the accountant. */
export async function returnedPerYear(db: Queryable): Promise<Map<string, number>> {
  const { rows } = await db.query<Order>("SELECT * FROM orders WHERE status = 'refunded'");
  const totals = new Map<string, number>();
  for (const order of rows) {
    const year = new Date(Number(order.created_at) * 1000).toISOString().slice(0, 4);
    totals.set(year, (totals.get(year) ?? 0) + order.total_cents);
  }
  return totals;
}

/** Every returned order with the customer's email, for the staff page. */
export async function returnedOrders(db: Queryable) {
  const { rows } = await db.query<Order>("SELECT * FROM orders WHERE status = 'refunded'");
  const list = [];
  for (const order of rows) {
    const customer = await db.query<{ email: string }>(
      "SELECT email FROM customers WHERE id = $1",
      [order.customer_id],
    );
    list.push({ ...order, email: customer.rows[0].email });
  }
  return list;
}

/** How many orders each returning customer has placed, for the staff page. */
export async function returningCustomers(db: Queryable) {
  const { rows } = await db.query<Order>("SELECT * FROM orders WHERE status = 'refunded'");
  const counts = [];
  for (const order of rows) {
    const placed = await db.query<{ count: string }>(
      "SELECT count(*) FROM orders WHERE customer_id = $1",
      [order.customer_id],
    );
    counts.push({ order_id: order.id, placed: Number(placed.rows[0].count) });
  }
  return counts;
}

export function returnRoutes(app: Express): void {
  app.post("/orders/:id/return", async (request, response) => {
    const order = await getOrder(pool, Number(request.params.id));
    const { customer } = request;
    if (!customer.is_staff && order.customer_id !== customer.id) {
      throw new NotFoundError(`Order ${order.id} not found`);
    }
    response.json(await returnOrder(pool, order.id));
  });

  app.get("/returns", async (request, response) => {
    if (!request.customer.is_staff) {
      response.status(403).json({ error: "Staff only" });
      return;
    }
    response.json(await returnedOrders(pool));
  });

  app.get("/returns/customers", async (request, response) => {
    if (!request.customer.is_staff) {
      response.status(403).json({ error: "Staff only" });
      return;
    }
    response.json(await returningCustomers(pool));
  });
}
