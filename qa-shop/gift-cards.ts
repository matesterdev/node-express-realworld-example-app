import { Pool } from 'pg';
import { Request, Response } from 'express';

// A customer spends part of a gift card at checkout.
export const redeemGiftCard = (pool: Pool) => async (req: Request, res: Response) => {
  const { amount } = req.body;
  if (!Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({ error: 'The amount must be a whole number of cents above zero.' });
  }
  const found = await pool.query('SELECT * FROM gift_cards WHERE code = $1', [req.params.code]);
  const card = found.rows[0];
  if (!card) {
    return res.status(404).json({ error: 'This gift card does not exist.' });
  }
  const left = card.balance - amount;
  await pool.query('UPDATE gift_cards SET balance = $1 WHERE code = $2', [left, card.code]);
  res.json({ left });
};

// The price a customer pays, in euros: 10% off 19.99 gives 17.991.
export const priceAfterDiscount = (price: number, percent: number) => price - price * (percent / 100);
