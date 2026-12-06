import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, emptyCart } from '../src/cart.ts';
import { findCoupon, parseCoupons } from '../src/coupons.ts';
import { subtotal, totals } from '../src/pricing.ts';

const cable = { sku: 'CBL-1', name: 'XLR Cable', price: 999 };
const headphones = { sku: 'HP-3', name: 'Headphones', price: 14900 };
const coupons = parseCoupons(
  '[{"code":"welcome5","percentOff":5},{"code":"SAVE10","percentOff":10,"minSpend":"50.00"}]',
);

test('subtotal multiplies price by quantity', () => {
  assert.equal(subtotal(addItem(addItem(emptyCart(), cable, 3), headphones)), 17897);
});

test('parseCoupons upper-cases codes and reads minSpend as cents', () => {
  assert.deepEqual(findCoupon(coupons, 'Welcome5'), { code: 'WELCOME5', percentOff: 5, minSpend: 0 });
  assert.equal(findCoupon(coupons, 'save10')?.minSpend, 5000);
});

test('a coupon applies only once the minimum spend is reached, and tax comes after the discount', () => {
  const save10 = findCoupon(coupons, 'SAVE10');
  const small = addItem(emptyCart(), cable, 2);
  assert.equal(totals(small, { coupon: save10 }).discount, 0);
  const big = addItem(emptyCart(), headphones);
  assert.deepEqual(totals(big, { coupon: save10, taxRatePercent: 17 }), {
    subtotal: 14900,
    discount: 1490,
    tax: 2280,
    total: 15690,
  });
});
