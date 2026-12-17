# Code style

Most of this is enforced by ESLint (`eslint.config.js`). The rest is on you.

## Enforced

- Max 150 lines per source file, 300 per test (blank lines and comments don't count). Split by responsibility.
- `curly: all`, braces on their own lines, blank line before every `return`.
- No single-letter names except `i j x y a b _`.
- Module-level logic and utils are `function name() {}`, not arrow consts.
- `.utils.ts` files hold functions only — no module-level `const`/`let`.
- Unused args start with `_` (Express error middleware needs four params).

## Not enforced, still the rule

- No TS `enum`. Fixed value sets are `as const` objects in `consts/` with a derived type in `types/`.
- No bare string literals for states — use the const (`SERVICE_STATUS.up`, not `'up'`).
- User-facing messages and HTTP statuses come from consts (`API_ERROR_MESSAGE`, `HTTP_STATUS`), not literals.
- No inline logic in returned objects: compute named consts first, then return them.
- Frontend (phase 8): JSX conditionals are `cond ? <X /> : null`, never `&&`.
- Comments only for the non-obvious _why_. Short.
- `eslint-disable` needs a comment saying why.
