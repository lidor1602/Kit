{{SKILL}} Add bulk pricing. Build it test-first.

A product can have quantity tiers: buying at least N units of it makes every unit on that line cost
a lower price. In the price list, tiers come in an optional fourth column, for example:

    sku,name,price,tiers
    CBL-1,XLR Cable,9.99,10@8.49|50@6.99

means 10 or more cables cost $8.49 each, and 50 or more cost $6.99 each.

- A line uses the tier with the highest minimum quantity it reaches; below the lowest tier it uses the
  normal price. Tiers may be listed in any order.
- Lines without the fourth column behave exactly as today.
- A malformed tier (such as `10@abc` or `0@5.00`), or a tier price above the normal price, makes
  `importPriceList` throw an error that names the product's SKU.
- `subtotal` and `totals` use the tier price.
