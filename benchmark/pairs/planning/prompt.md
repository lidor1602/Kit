{{SKILL}} Plan this feature. Planning only: don't write any code yet.

Saved carts. `saveCart(cart)` returns a string a shopper's browser can store (for example in
localStorage), and `loadCart(saved, catalog)` turns it back into a cart.

Decisions already made:
- Store only each line's SKU and quantity, never prices or names.
- On load, prices and names come from the current catalog, so a saved cart always shows today's prices.
- SKUs that are no longer in the catalog are dropped, and the caller is told which ones were dropped.
- The saved format carries a version number so it can change later.
- A corrupt string, or one with an unknown version, gives a clear error instead of an empty cart.
