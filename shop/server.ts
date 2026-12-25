import express, { type NextFunction, type Request, type Response } from "express";
import { CouponError, discountFor, findCoupon, markUsed } from "./coupons.ts";
import { pool } from "./db.ts";
import { invoiceText } from "./invoices.ts";
import {
  createOrder,
  getOrder,
  listOrders,
  NotFoundError,
  refundOrder,
  subtotal,
  type Order,
} from "./orders.ts";
import { payments } from "./payments.ts";
import { currentCustomer } from "./session.ts";

export const app = express();
app.use(express.json());
app.use(currentCustomer);

function assertCanAccess(request: Request, order: Order): void {
  const { customer } = request;
  if (!customer.is_staff && order.customer_id !== customer.id) {
    throw new NotFoundError(`Order ${order.id} not found`);
  }
}

app.post("/orders", async (request, response) => {
  const { lines, coupon: couponCode } = request.body;
  const amount = subtotal(lines);
  const coupon = couponCode ? await findCoupon(pool, couponCode) : null;
  const discountCents = coupon ? discountFor(coupon, amount) : 0;

  const { paymentId } = await payments.charge(request.customer.id, amount - discountCents);
  const order = await createOrder(
    pool,
    request.customer.id,
    lines,
    paymentId,
    coupon ? { code: coupon.code, discountCents } : null,
  );
  if (coupon) await markUsed(pool, coupon);
  response.status(201).json(order);
});

app.get("/orders", async (request, response) => {
  const page = Math.max(1, Number(request.query.page) || 1);
  response.json(await listOrders(pool, request.customer.id, page));
});

app.get("/orders/:id", async (request, response) => {
  const order = await getOrder(pool, Number(request.params.id));
  if (!order) throw new NotFoundError("Order not found");
  assertCanAccess(request, order);
  response.json(order);
});

app.post("/orders/:id/refund", async (request, response) => {
  const order = await getOrder(pool, Number(request.params.id));
  if (!order) throw new NotFoundError("Order not found");
  await refundOrder(pool, payments, order, request.body.amountCents);
  console.info(`Order ${order.id} refunded by customer ${request.customer.id}`);
  response.status(204).end();
});

app.get("/orders/:id/invoice", async (request, response) => {
  const order = await getOrder(pool, Number(request.params.id));
  assertCanAccess(request, order);
  response.type("text/plain").send(await invoiceText(pool, order.id));
});

app.use((error: Error, _request: Request, response: Response, _next: NextFunction) => {
  if (error instanceof NotFoundError) {
    response.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof CouponError) {
    response.status(422).json({ error: error.message });
    return;
  }
  console.error(error);
  response.status(500).json({ error: "Something went wrong" });
});

if (process.env.NODE_ENV !== "test") app.listen(Number(process.env.PORT ?? 3000));
