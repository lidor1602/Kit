import type { Cart } from './cart.ts';
import type { Coupon } from './coupons.ts';
import { percentOf, type Cents } from './money.ts';

export type Totals = { subtotal: Cents; discount: Cents; tax: Cents; total: Cents };
export type TotalsOptions = { coupon?: Coupon; taxRatePercent?: number };

export function subtotal(cart: Cart): Cents {
  return cart.lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
}

/** A coupon applies only when the subtotal reaches its minimum spend. Tax is charged after the discount. */
export function totals(cart: Cart, options: TotalsOptions = {}): Totals {
  const { coupon, taxRatePercent = 0 } = options;
  const sub = subtotal(cart);
  const discount = coupon && sub >= coupon.minSpend ? percentOf(sub, coupon.percentOff) : 0;
  const tax = percentOf(sub - discount, taxRatePercent);
  return { subtotal: sub, discount, tax, total: sub - discount + tax };
}
