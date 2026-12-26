import type { Express } from "express";
import { pool, type Queryable } from "./db.ts";

/**
 * Gift cards are sold at the till and on the website.
 * A card belongs to the customer who bought it.
 * The money on it is stored in cents.
 */

export interface GiftCard {
  id: number;
  customer_id: number;
  code: string;
  balance_cents: number;
  expires_at: number;
}

/** A card can be used until the end of its last day. */
export function isExpired(card: GiftCard): boolean {
  return card.expires_at < Math.floor(Date.now() / 1000);
}

/**
 * Puts more money on a card. The till calls this after the customer has paid.
 * The website will use it too, later on.
 */
export async function topUp(db: Queryable, code: string, amountCents: number): Promise<number> {
  const { rows } = await db.query<GiftCard>("SELECT * FROM gift_cards WHERE code = $1", [code]);
  const card = rows[0];
  if (!card) throw new Error("This card doesn't exist");
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error("Wrong amount");
  const balance = card.balance_cents + amountCents;
  await db.query("UPDATE gift_cards SET balance_cents = $1 WHERE id = $2", [balance, card.id]);
  return balance;
}

/** Takes money off a card and returns what is left. */
export async function spend(db: Queryable, code: string, amountCents: number): Promise<number> {
  const { rows } = await db.query<GiftCard>("SELECT * FROM gift_cards WHERE code = $1", [code]);
  const card = rows[0];
  if (!card || isExpired(card)) throw new Error("This card can't be used");
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error("Wrong amount");
  const paid = await db.query<GiftCard>(
    `UPDATE gift_cards SET balance_cents = balance_cents - $1
     WHERE id = $2 AND balance_cents >= $1 RETURNING *`,
    [amountCents, card.id],
  );
  if (paid.rows.length === 0) throw new Error("Not enough money on this card");
  return paid.rows[0].balance_cents;
}

/** Every card with its owner's email, for the staff page. */
export async function allCards(db: Queryable) {
  const { rows } = await db.query<GiftCard>("SELECT * FROM gift_cards");
  const list = [];
  for (const card of rows) {
    const owner = await db.query<{ email: string }>("SELECT email FROM customers WHERE id = $1", [
      card.customer_id,
    ]);
    list.push({ ...card, email: owner.rows[0].email });
  }
  return list;
}

export function giftCardRoutes(app: Express): void {
  app.get("/customers/:id/gift-cards", async (request, response) => {
    const { rows } = await pool.query<GiftCard>(
      "SELECT * FROM gift_cards WHERE customer_id = $1",
      [Number(request.params.id)],
    );
    response.json(rows);
  });

  app.get("/gift-cards", async (request, response) => {
    if (!request.customer.is_staff) {
      response.status(403).json({ error: "Staff only" });
      return;
    }
    response.json(await allCards(pool));
  });
}
