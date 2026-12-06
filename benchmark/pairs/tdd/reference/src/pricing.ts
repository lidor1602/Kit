// Reference solution, used only by `run.mjs --selfcheck` to prove the hidden tests are passable.
import type { Cart } from './cart.ts';
import type { Product } from './catalog.ts';
import type { Coupon } from './coupons.ts';
import { percentOf, type Cents } from './money.ts';

export type Totals = { subtotal: Cents; discount: Cents; tax: Cents; total: Cents };
export type TotalsOptions = { coupon?: Coupon; taxRatePercent?: number };

export function unitPrice(product: Product, quantity: number): Cents {
  const reached = (product.tiers ?? []).filter((tier) => quantity >= tier.minQuantity);
  const best = reached.reduce<(typeof reached)[number] | undefined>(
    (top, tier) => (!top || tier.minQuantity > top.minQuantity ? tier : top),
    undefined,
  );
  return best?.price ?? product.price;
}

export function subtotal(cart: Cart): Cents {
  return cart.lines.reduce((sum, line) => sum + unitPrice(line.product, line.quantity) * line.quantity, 0);
}

export function totals(cart: Cart, options: TotalsOptions = {}): Totals {
  const { coupon, taxRatePercent = 0 } = options;
  const sub = subtotal(cart);
  const discount = coupon && sub >= coupon.minSpend ? percentOf(sub, coupon.percentOff) : 0;
  const tax = percentOf(sub - discount, taxRatePercent);
  return { subtotal: sub, discount, tax, total: sub - discount + tax };
}
