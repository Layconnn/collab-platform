# Test-first change

Implement `$ARGUMENTS` test-first.

1. Find the suite that owns the behavior: `apps/commons/server/**/*.test.mjs` (`node --test`, Prisma and Redis faked in memory), the decision suites (real `_decision_test` database), or `apps/commons/components/**/*.test.tsx` (Vitest + Testing Library, hooks mocked).
2. Write the failing test first, including the negative case for any permission or tenant rule. Run only that suite and confirm it fails for the expected reason.
3. Make the smallest change that passes. Re-run the suite, then typecheck and lint.
4. Refactor with the suite green. Report the tests added and the commands you ran with their results.
