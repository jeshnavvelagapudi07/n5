# Progress log (production readiness)

Updated incrementally. Newest entry first.

## 2026-12-13 — session 3 (handover phase)

- **Current task:** fix SYNC-PUSH-BEFORE-PULL (new data-loss finding), then write docs/production/* handover.
- **Done earlier today:** audit + register (commit 12581f3), Batch 1 (3dfc890), Batch 2 (070197f). Baseline tests at fdc9618: 16 unit / 49 e2e pass. After Batch 2: 18 unit / 52 e2e pass, `npm run check:data` pass.
- **Next action if this session stops:** open docs/production/AGENT_HANDOVER.md (or, if missing, docs/audit/HANDOFF.md) and continue with task T-01.

### 2026-12-13 — new finding fixed: SYNC-01 push before pull (data loss)
- `app/js/sync.js`: if the first cloud read failed (offline, 5xx, read quota exhausted), the retry pushed this device's copy without merging the cloud copy, overwriting newer progress from other devices. Now nothing is pushed until a pull+merge succeeded in this session (`pulled`, `pullMerge()`); also fixed an unhandled rejection from the internal `pushing` promise.
- Test: e2e "accounts: a device that couldn't read the cloud never overwrites newer cloud progress" — fails on the old code ("the cloud still has lesson 1 …"), passes now. Full suite running.
- Docs written: CODEBASE_CONTEXT.md, SECURITY_AUDIT.md, SCALABILITY_PLAN.md (moved from docs/audit/capacity.md + §7–9). Checklist now generated as docs/production/MASTER_CHECKLIST.md. Next: ARCHITECTURE_BLUEPRINT, IMPLEMENTATION_TASKS, AGENT_HANDOVER.
- Full suite after SYNC-01 fix: unit 18/18, all browser tests passed (EXIT 0). Committing now.
