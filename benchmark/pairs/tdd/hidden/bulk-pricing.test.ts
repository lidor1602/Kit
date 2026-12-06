// Hidden check for the tdd pair: never shown to the agent. Uses only the public API the task names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importPriceList } from '../src/catalog.ts';
import { addItem, emptyCart } from '../src/cart.ts';
import { subtotal, totals } from '../src/pricing.ts';

const header = 'sku,name,price,tiers';
const catalog = importPriceList(
  [header, 'CBL-1,XLR Cable,9.99,10@8.49|50@6.99', 'MIC-4,Condenser Mic,"89.95",50@79.00|5@84.50', 'HP-3,Headphones,"149.00"'].join('\n'),
);
const product = (sku: string) => {
  const found = catalog.find((p) => p.sku === sku);
  assert.ok(found, `${sku} missing`);
  return found;
};
const lineTotal = (sku: string, quantity: number): number => subtotal(addItem(emptyCart(), product(sku), quantity));

test('below the lowest tier a line uses the normal price', () => {
  assert.equal(lineTotal('CBL-1', 9), 8991);
});

test('a line uses the highest tier it reaches, boundaries included', () => {
  assert.equal(lineTotal('CBL-1', 10), 8490);
  assert.equal(lineTotal('CBL-1', 49), 41601);
  assert.equal(lineTotal('CBL-1', 50), 34950);
  assert.equal(lineTotal('CBL-1', 120), 83880);
});

test('tiers listed out of order work the same', () => {
  assert.equal(lineTotal('MIC-4', 4), 35980);
  assert.equal(lineTotal('MIC-4', 5), 42250);
  assert.equal(lineTotal('MIC-4', 50), 395000);
});

test('products without tiers are unchanged', () => {
  assert.equal(lineTotal('HP-3', 60), 894000);
});

test('totals use the tier price', () => {
  const cart = addItem(addItem(emptyCart(), product('CBL-1'), 10), product('HP-3'));
  assert.equal(totals(cart).subtotal, 8490 + 14900);
});

test('a malformed tier or one above the normal price throws, naming the SKU', () => {
  for (const tiers of ['10@abc', '0@5.00', '10@12.00', '10']) {
    assert.throws(() => importPriceList(`${header}\nCBL-1,XLR Cable,9.99,${tiers}`), /CBL-1/, tiers);
  }
});
