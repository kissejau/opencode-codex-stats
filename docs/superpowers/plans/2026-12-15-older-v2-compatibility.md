# Older OpenCode V2 Compatibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Declare and continuously verify OpenCode 2.1.0 as the oldest supported V2 version.

**Architecture:** Reuse the existing packed-plugin smoke test, install the package's production dependencies in its temporary extraction, and run that smoke test against the minimum and current CI versions. Keep runtime code and package dependency versions unchanged.

**Tech Stack:** OpenCode CLI, Node.js/npm, Python smoke test, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-15-older-v2-compatibility-design.md`

## Global Constraints

- Minimum supported OpenCode version is 2.1.0.
- Do not change `@opencode/plugin` 2.4.2 or the existing OpenTUI peer ranges.
- Do not add runtime compatibility shims or claim support for 2.0.0.

## Review Focus

- An unpacked package with production dependencies installed must still activate its server/RPC part and TUI settings command; exercise with the existing smoke test on OpenCode 2.1.0 and 2.4.2.
- The README's minimum supported version must match CI's oldest smoke-test version; check both values after editing.

---

### Task 1: Verify the packed plugin across the supported range

**Files:**
- Modify: `test/smoke.py`
- Modify: `.github/workflows/test.yml`
- Modify: `README.md`

**Interfaces:**
- Consumes: Existing `test/smoke.py` packed-plugin server/RPC and TUI settings checks.
- Produces: Smoke runs on OpenCode 2.1.0 and 2.4.2 after installing the packed package's production dependencies.

- [x] **Step 1: Install production dependencies in the extracted package**

Update `test/smoke.py` to run `npm install --prefix <extracted package> --omit=dev --ignore-scripts --no-audit --no-fund` after extraction and before configuring OpenCode.

- [x] **Step 2: Run the smoke test against OpenCode 2.1.0**

Run: `PATH=<OpenCode 2.1.0 bin>:$PATH python3 test/smoke.py`
Expected: server/RPC and TUI settings checks both print `OK`.

- [x] **Step 3: Add the tested CI version matrix**

Run the existing workflow job against `@opencode/cli` versions `2.1.0` and `2.4.2`; install the selected version from the matrix.

- [x] **Step 4: Document the supported floor**

Update `README.md` to say OpenCode 2.1.0 or later, noting the CI smoke-test versions.

- [x] **Step 5: Run the full checks**

Run: `npm test`, `npm run typecheck`, `npm pack --dry-run`, and `git diff --check`.
Expected: all commands exit successfully; packed smoke passes for both matrix versions.
