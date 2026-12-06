# Discontinue products

Work in the shop project in the current directory.

Products can now be discontinued. Add an optional `discontinued` flag to `Product`, mark Refactoring (`BOOK-002`) as discontinued, and make `findProduct` return `undefined` for a discontinued product. Update any test that used `BOOK-002` to use another book, and add a test that `findProduct("BOOK-002")` returns `undefined`.

Done when `npm test`, `npm run lint` and `npm run typecheck` pass.
