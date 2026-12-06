import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findProduct, importPriceList } from '../src/catalog.ts';

const CSV = ['sku,name,price', 'CBL-1,XLR Cable,9.99', '', 'HP-3,"Headphones, closed-back","149.00"'].join('\n');

test('importPriceList reads products, quoted fields and skips the header and blank lines', () => {
  assert.deepEqual(importPriceList(CSV), [
    { sku: 'CBL-1', name: 'XLR Cable', price: 999 },
    { sku: 'HP-3', name: 'Headphones, closed-back', price: 14900 },
  ]);
});

test('importPriceList names the line of a malformed row', () => {
  assert.throws(() => importPriceList('sku,name,price\nCBL-1,XLR Cable'), /line 2/);
});

test('findProduct looks products up by SKU', () => {
  const catalog = importPriceList(CSV);
  assert.equal(findProduct(catalog, 'HP-3')?.price, 14900);
  assert.equal(findProduct(catalog, 'NOPE'), undefined);
});
