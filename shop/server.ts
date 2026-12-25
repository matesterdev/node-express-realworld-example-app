import express, { type NextFunction, type Request, type Response } from "express";
import { pool } from "./db.ts";
import { invoiceText } from "./invoices.ts";
import { createOrder, getOrder, NotFoundError, subtotal, type Order } from "./orders.ts";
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
  const { lines } = request.body;
  const { paymentId } = await payments.charge(request.customer.id, subtotal(lines));
  const order = await createOrder(pool, request.customer.id, lines, paymentId);
  response.status(201).json(order);
});

app.get("/orders/:id", async (request, response) => {
  const order = await getOrder(pool, Number(request.params.id));
  assertCanAccess(request, order);
  response.json(order);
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
  console.error(error);
  response.status(500).json({ error: "Something went wrong" });
});

if (process.env.NODE_ENV !== "test") app.listen(Number(process.env.PORT ?? 3000));
