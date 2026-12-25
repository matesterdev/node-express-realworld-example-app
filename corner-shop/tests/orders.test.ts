import assert from "node:assert/strict";
import { test } from "node:test";
import { getOrder, NotFoundError, subtotal } from "../src/orders.ts";

test("subtotal adds quantity times unit price", () => {
  const lines = [
    { name: "Bread", unit_cents: 250, quantity: 2 },
    { name: "Milk", unit_cents: 120, quantity: 1 },
  ];
  assert.equal(subtotal(lines), 620);
});

test("getOrder throws for an unknown order", async () => {
  const db = { query: async () => ({ rows: [], rowCount: 0 }) };
  await assert.rejects(getOrder(db, 1), NotFoundError);
});
