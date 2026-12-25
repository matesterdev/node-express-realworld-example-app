import type { Queryable } from "./db.ts";

export interface Coupon {
  code: string;
  percent_off: number | null;
  cents_off: number | null;
  max_uses: number;
  used: number;
  expires_at: number;
}

export class CouponError extends Error {}

const CODE_LENGTH = 8;

/** Coupon codes are printed on flyers, so people type them in any case and with spaces. */
export function normalizeCode(input: string): string {
  return input.replace(/\s+/g, "").toUpperCase();
}

export async function findCoupon(db: Queryable, input: string): Promise<Coupon> {
  const code = normalizeCode(input);
  const { rows } = await db.query<Coupon>("SELECT * FROM coupons WHERE code = $1", [code]);
  const coupon = rows[0];
  if (coupon == null) throw new CouponError("This coupon doesn't exist");
  if (coupon.expires_at * 1000 < Date.now()) throw new CouponError("This coupon has expired");
  if (coupon.used >= coupon.max_uses) throw new CouponError("This coupon was used up");
  return coupon;
}

export function discountFor(coupon: Coupon, subtotalCents: number): number {
  if (coupon.percent_off != null) {
    return Math.round((subtotalCents * coupon.percent_off) / 100);
  }
  return coupon.cents_off ?? 0;
}

export async function markUsed(db: Queryable, coupon: Coupon): Promise<void> {
  await db.query("UPDATE coupons SET used = $1 WHERE code = $2", [coupon.used + 1, coupon.code]);
}

/** Codes for a new flyer. Letters that look like digits are left out. */
export function newCode(random: () => number = Math.random): string {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += letters[Math.floor(random() * letters.length)];
  return code;
}
