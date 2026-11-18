# Repository coding instructions

Read and follow [AGENTS.md](../AGENTS.md) before changing code. Its test-driven
development workflow applies to all AI-authored behavior changes and bug fixes:
run a test that fails for the expected behavioral reason before implementation,
make it pass with the smallest change, then refactor with tests staying green.

Run `npm run check` before completing code changes and `npm run build` for
production, dependency, or Next.js configuration changes. Report the actual
red/green evidence and validation results; never claim checks that were not run.
See [AGENTS.md](../AGENTS.md) for exceptions and blocked-test handling.
