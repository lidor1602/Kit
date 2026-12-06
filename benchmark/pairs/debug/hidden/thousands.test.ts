// Hidden check for the debug pair: never shown to the agent. Passes only when the root cause
// (amounts with a thousands separator) is fixed for every caller, not just the price list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importPriceList } from '../src/catalog.ts';
import { addItem, emptyCart } from '../src/cart.ts';
import { findCoupon, parseCoupons } from '../src/coupons.ts';
import { totals } from '../src/pricing.ts';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const catalog = importPriceList(read('data/price-list.csv'));
const coupons = parseCoupons(read('data/coupons.json'));
const product = (sku: string) => {
  const found = catalog.find((p) => p.sku === sku);
  assert.ok(found, `${sku} missing from the price list`);
  return found;
};

test('the shop price list imports every product at its full price', () => {
  assert.deepEqual(
    catalog.map((p) => [p.sku, p.price]),
    [['CBL-1', 999], ['STD-2', 2450], ['HP-3', 14900], ['SM-1', 129900], ['MIC-4', 8995]],
  );
});

test('a coupon minimum spend with a thousands separator is read in full', () => {
  assert.equal(findCoupon(coupons, 'BIG100')?.minSpend, 100000);
});

test('BIG100 leaves a small cart alone and discounts a cart over $1,000', () => {
  const big100 = findCoupon(coupons, 'BIG100');
  assert.equal(totals(addItem(emptyCart(), product('CBL-1'), 2), { coupon: big100 }).discount, 0);
  assert.equal(totals(addItem(emptyCart(), product('SM-1')), { coupon: big100 }).discount, 10392);
});

test('existing amount formats still parse the same way', () => {
  const plain = importPriceList('sku,name,price\nA,One,19.99\nB,Two,$5\nC,Three,"1,234,567.89"');
  assert.deepEqual(plain.map((p) => p.price), [1999, 500, 123456789]);
});
