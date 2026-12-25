import type { Queryable } from "./db.ts";

export interface Coupon {
  code: string;
  percent_off: number;
  max_uses: number;
  used: number;
}

export class CouponError extends Error {}

export async function findCoupon(db: Queryable, code: string): Promise<Coupon> {
  const { rows } = await db.query<Coupon>("SELECT * FROM coupons WHERE code = $1", [code]);
  const coupon = rows[0];
  if (!coupon) throw new CouponError("This coupon doesn't exist");
  if (coupon.used >= coupon.max_uses) throw new CouponError("This coupon was used up");
  return coupon;
}

export function discountFor(coupon: Coupon, subtotalCents: number): number {
  return Math.round((subtotalCents * coupon.percent_off) / 100);
}

export async function markUsed(db: Queryable, coupon: Coupon): Promise<void> {
  const { rowCount } = await db.query(
    "UPDATE coupons SET used = used + 1 WHERE code = $1 AND used < max_uses",
    [coupon.code],
  );
  if (rowCount !== 1) throw new CouponError("This coupon was used up");
}

/** Gives one use back when an order is cancelled. */
export async function giveBack(db: Queryable, code: string): Promise<void> {
  const { rows } = await db.query<Coupon>("SELECT * FROM coupons WHERE code = $1", [code]);
  const coupon = rows[0];
  if (!coupon || coupon.used === 0) return;
  await db.query("UPDATE coupons SET used = $1 WHERE code = $2", [coupon.used - 1, code]);
}
