import type { Order } from "./orders.ts";

const RETURN_DAYS = 30;

/** Customers can send an order back within 30 days. */
export function canReturn(order: Order): boolean {
  const age = Math.floor(Date.now() / 1000) - Number(order.created_at);
  return age <= RETURN_DAYS * 24 * 60 * 60;
}
