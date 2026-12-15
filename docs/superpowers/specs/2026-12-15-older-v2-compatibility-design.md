# Older OpenCode V2 Compatibility

## Intent

Support the oldest OpenCode V2 release that the packed plugin has been shown to run on, so users on older V2 installs are not excluded unnecessarily.

## Goals and non-goals

- Document OpenCode 2.1.0 as the minimum supported version and smoke-test it in CI alongside the existing 2.4.2 target.
- Exercise the packed package with its declared npm dependencies installed.
- Do not claim support for OpenCode 2.0.0, add compatibility shims, or change the `@opencode/plugin` version unless testing shows that is necessary.

## Constraints

- Keep the package API and feature behavior unchanged.
- Preserve the existing test and release checks.
- The project currently develops against `@opencode/plugin` 2.4.2 and OpenTUI 0.6.6+ peer ranges.

## Approaches

- Lower `@opencode/plugin` and OpenTUI requirements to target 2.0.0: rejected because smoke testing 2.0.0 still failed to load the TUI part, even with `@opencode/plugin` 2.0.0 and OpenTUI 0.5.10.
- Keep the current declared dependency and set the minimum to 2.1.0: selected because the packed plugin passed on OpenCode 2.1.0 and 2.4.3, including with package dependencies installed.
- Keep the 2.4.2-only requirement: safe but needlessly excludes 2.1.0, which passed the same smoke test.

## Design

Update the README's minimum version and expand the existing CI smoke test to run against OpenCode 2.1.0 and 2.4.2. The smoke test will install the unpacked package's production dependencies before starting OpenCode, so the test represents an npm-installed plugin more closely. Keep the current `@opencode/plugin` and OpenTUI declarations; lowering them is not required for the tested floor.

## Builder decisions

The existing smoke test's server/RPC and TUI-settings checks define compatibility. OpenCode 2.0.0 remains unsupported because its TUI smoke test failed; support below 2.1.0 is out of scope.
