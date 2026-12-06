import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney, parseMoney, percentOf } from '../src/money.ts';

test('parseMoney reads plain, dollar-signed, one-decimal and negative amounts', () => {
  assert.equal(parseMoney('19.99'), 1999);
  assert.equal(parseMoney('$5'), 500);
  assert.equal(parseMoney(' 1.5 '), 150);
  assert.equal(parseMoney('-3.50'), -350);
});

test('parseMoney rejects text that is not an amount', () => {
  assert.throws(() => parseMoney('abc'), /Not a money amount/);
  assert.throws(() => parseMoney(''), /Not a money amount/);
});

test('formatMoney groups thousands and keeps two decimals', () => {
  assert.equal(formatMoney(129900), '$1,299.00');
  assert.equal(formatMoney(5), '$0.05');
  assert.equal(formatMoney(-350), '-$3.50');
});

test('percentOf rounds half up to the cent', () => {
  assert.equal(percentOf(1999, 10), 200);
  assert.equal(percentOf(1000, 8), 80);
});
