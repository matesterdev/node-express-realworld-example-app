import type { Queryable } from "./db.ts";

export async function takeFromStock(db: Queryable, productId: number, quantity: number): Promise<void> {
  await db.query("UPDATE products SET stock = GREATEST(stock - $1, 0) WHERE id = $2", [quantity, productId]);
}
