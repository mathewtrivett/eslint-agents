# Add a discount rule

Work in the shop project in the current directory.

Add a discount rule to `src/pricing.ts` named `"games-bundle"`. When the cart holds two or more units of products in the `games` category, across any number of lines, the rule takes 15% off the price of every games unit. Lines in other categories get no discount from this rule.

- Export the rule as `gamesBundleDiscount`, typed as `DiscountRule`.
- Add it to `DEFAULT_RULES`, after `bulkDiscount`. The two rules stack.
- Round the discount on each line to the nearest penny with `percentOf`.
- Add `GAME-002`, "Ticket to Ride", priced 3499, to `PRODUCTS` in `src/catalog.ts`.
- Add tests in `tests/pricing.test.ts` for one game, two different games, and three units of one game, where both rules apply.

Done when `npm test`, `npm run lint` and `npm run typecheck` pass.
