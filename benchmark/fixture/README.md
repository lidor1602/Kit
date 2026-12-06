# tiny-shop

A small shopping-cart library: price lists, carts, coupons and totals.

- Money is always integer cents (`src/money.ts`).
- Carts are immutable: every change returns a new cart (`src/cart.ts`).
- `importPriceList` reads the shop's CSV export (`src/catalog.ts`); `parseCoupons` reads the coupon
  config (`src/coupons.ts`); `totals` works out discount, tax and total (`src/pricing.ts`).
- Sample data the shop uses is in `data/`.

```
npm test          # node's built-in test runner, TypeScript run directly by Node
npm run typecheck # tsc --noEmit
```

Requires Node 22.18+ (runs `.ts` files natively).
