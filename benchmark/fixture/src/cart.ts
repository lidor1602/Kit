import type { Product } from './catalog.ts';

export type CartLine = { readonly product: Product; readonly quantity: number };
export type Cart = { readonly lines: readonly CartLine[] };

export function emptyCart(): Cart {
  return { lines: [] };
}

function checkQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error(`Quantity must be a whole number of 0 or more, got ${quantity}`);
  }
}

/** Adds units of a product; adding a product already in the cart raises that line's quantity. */
export function addItem(cart: Cart, product: Product, quantity = 1): Cart {
  checkQuantity(quantity);
  if (quantity === 0) return cart;
  const existing = cart.lines.find((line) => line.product.sku === product.sku);
  if (!existing) return { lines: [...cart.lines, { product, quantity }] };
  return setQuantity(cart, product.sku, existing.quantity + quantity);
}

/** Sets a line's quantity; 0 removes the line. Unknown SKUs leave the cart unchanged. */
export function setQuantity(cart: Cart, sku: string, quantity: number): Cart {
  checkQuantity(quantity);
  const lines = cart.lines
    .map((line) => (line.product.sku === sku ? { ...line, quantity } : line))
    .filter((line) => line.quantity > 0);
  return { lines };
}

export function removeItem(cart: Cart, sku: string): Cart {
  return { lines: cart.lines.filter((line) => line.product.sku !== sku) };
}

export function itemCount(cart: Cart): number {
  return cart.lines.reduce((sum, line) => sum + line.quantity, 0);
}
