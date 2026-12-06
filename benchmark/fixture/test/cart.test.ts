import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, emptyCart, itemCount, removeItem, setQuantity } from '../src/cart.ts';

const cable = { sku: 'CBL-1', name: 'XLR Cable', price: 999 };
const stand = { sku: 'STD-2', name: 'Mic Stand', price: 2450 };

test('addItem merges repeated products into one line', () => {
  const cart = addItem(addItem(emptyCart(), cable, 2), cable, 3);
  assert.equal(cart.lines.length, 1);
  assert.equal(cart.lines[0]?.quantity, 5);
});

test('carts are never mutated', () => {
  const before = addItem(emptyCart(), cable);
  const after = addItem(before, stand);
  assert.equal(before.lines.length, 1);
  assert.equal(after.lines.length, 2);
});

test('setQuantity to 0 and removeItem both drop the line', () => {
  const cart = addItem(addItem(emptyCart(), cable), stand, 2);
  assert.equal(itemCount(setQuantity(cart, 'CBL-1', 0)), 2);
  assert.equal(itemCount(removeItem(cart, 'STD-2')), 1);
});

test('quantities must be whole numbers of 0 or more', () => {
  assert.throws(() => addItem(emptyCart(), cable, -1), /whole number/);
  assert.throws(() => addItem(emptyCart(), cable, 1.5), /whole number/);
});
