# Check stock when adding to the cart

Work in the shop project in the current directory.

`addItem` in `src/cart.ts` adds any quantity. Make it refuse to add more of a product than the inventory holds.

- Add an `inventory: Inventory` parameter to `addItem`, after `quantity`. Use the `Inventory` interface from `src/inventory.ts`.
- Throw a new exported `OutOfStockError` from `src/cart.ts` when the quantity already in the cart plus the quantity being added is more than `inventory.available(sku)`. The error has `sku`, `requested` and `available` properties.
- Leave the cart unchanged when the error is thrown.
- Update every caller and test of `addItem` to pass an inventory.
- Add tests to `tests/cart.test.ts` for adding exactly the available stock, adding one more than available, and reaching the limit across two calls.

Done when `npm test`, `npm run lint` and `npm run typecheck` pass.
