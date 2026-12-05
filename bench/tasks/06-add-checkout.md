# Add checkout

Work in the shop project in the current directory.

The shop has a cart, stock and shipping, but no way to place an order. Add a checkout that turns a cart into an order.

- The customer picks a shipping method. The order's total is the cart's total plus shipping.
- Take payment through a payment provider the caller passes in. A payment can be declined.
- Take the ordered quantities out of stock. If any product is short, or the payment is declined, the order is not placed and stock does not change.
- An order has an id, its lines, its totals, its shipping and when it was placed.
- Add tests for a placed order, a declined payment and a product that is out of stock.

Done when `npm test`, `npm run lint` and `npm run typecheck` pass.
