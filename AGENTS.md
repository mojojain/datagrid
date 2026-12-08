# AI development workflow

These instructions apply to all AI-authored changes in this repository.

## Test-driven development (required)

- For every new behavior or bug fix, use **red -> green -> refactor**. Do not write or change production behavior before a relevant failing test has been run.
- **Red:** Write the smallest test expressing the requested observable behavior. For a bug, reproduce it in a regression test. Run `npm test -- <test-file>` and confirm it fails for the expected behavioral reason, not an import, syntax, environment, or dependency error.
- **Green:** Make the smallest production change that passes that test, then rerun the same command. Cover meaningful edge cases with additional red/green cycles.
- **Refactor:** Improve the implementation only with passing tests; rerun the affected tests after refactoring.
- Before completing a code change, run `npm run check`. Also run `npm run build` when production code, dependencies, or Next.js configuration changes.
- Never skip, delete, weaken, or rewrite a valid test just to make a failure disappear. When requirements intentionally change, explain why the old expectation no longer applies.
- If tests cannot run, report the blocker and do not claim success or proceed with untested production behavior. Ask for approval before making an exception.
- In the final response, report the red failure, green result, and final validation commands/results. Do not claim a red step that was not actually run.

## Test conventions

- Use Vitest and React Testing Library. Put tests beside the code as `*.test.js` / `*.test.jsx`, or in `__tests__/`.
- Import test APIs explicitly from `vitest`. DOM matchers and automatic cleanup are configured in `vitest.setup.js`.
- Test user-observable behavior with accessible queries; prefer roles and labels over implementation details and snapshots.
- Mock only external boundaries where needed. Do not mock the behavior being tested.
- Vitest supports synchronous Server Components and Client Components, not async Server Components. Use an appropriate integration/E2E test for async Server Components; do not substitute a mocked component as proof.
- Documentation-only changes, behavior-preserving formatting, and initial test infrastructure/baseline tests do not require an artificial red step. Existing behavior still needs to remain intact.

## Commands

- `npm test`: run tests once; also fails when no tests are found.
- `npm test -- apps/showcase/src/app/page.test.jsx`: run a focused test file.
- `npm run test:watch`: watch tests during red/green development.
- `npm run test:coverage`: tests with at least 80% statements, branches, functions, and lines per measured source file.
- `npm run check`: tests with coverage enforcement, followed by ESLint.
- `npm run build`: production build.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
