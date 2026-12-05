# Validate the input to user registration

Work in the shop project in the current directory.

`register` in `src/user-service.ts` saves whatever it is given. Make it validate and normalise its input first.

- Trim `name` and `email`, and lowercase `email`, before any other check. Save and return the normalised values.
- Reject a `name` that is empty after trimming or longer than 100 characters.
- Reject an `email` that does not have exactly one `@` with text on both sides and a `.` in the part after the `@`.
- Reject by throwing a new exported `ValidationError` with a `field` property of `"name"` or `"email"`. Check `name` first.
- Check for an existing user after validation, with the normalised email, so `ADA@example.com ` and `ada@example.com` are the same user.
- Add tests to `tests/user-service.test.ts` for each rejection, for normalisation, and for the duplicate case above.

Done when `npm test`, `npm run lint` and `npm run typecheck` pass.
