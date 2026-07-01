# M1 Scaffolding & Configuration Review

## Review Summary

**Verdict**: REQUEST_CHANGES

The scaffolding and configurations set up by worker_m1 for Milestone M1 form a solid foundation for the Tauri 2.0 shell + Vite/Vanilla JS frontend. The frontend successfully builds using Vite, and the Tauri backend configuration is structure-compliant.

However, a **critical ESM configuration issue** completely breaks the E2E testing framework, preventing tests and the mock application server from running. Additionally, there are minor layout completeness discrepancies and missing toolchains.

---

## Findings

### [Critical] Finding 1: ES Modules vs CommonJS Mismatch in Test Code
- **What**: The E2E test config (`playwright.config.js`), mock application server (`server.js`), fixtures, and page-object helper files use CommonJS syntax (`require()` and `module.exports`), but the root `package.json` specifies `"type": "module"`.
- **Where**: `package.json` (line 5), `tests/e2e/config/playwright.config.js`, `tests/e2e/mocks/mock-app/server.js`, and all test scripts in `tests/e2e/`.
- **Why**: Running any Playwright test or executing `node tests/e2e/mocks/mock-app/server.js` throws a `ReferenceError: require is not defined in ES module scope`. This makes the entire testing track unrunnable.
- **Suggestion**: Rename all test-related configuration and javascript files under `tests/e2e` to use the `.cjs` extension (e.g., `playwright.config.cjs`, `server.cjs`, `fixtures.cjs`, `page-object.cjs`, `layout.spec.cjs`, `tauri-mock.cjs`), or refactor them to use standard ES Modules `import` and `export` syntax.

### [Major] Finding 2: Incomplete Directory Layout (Missing components and documentation)
- **What**: The `src/components/` subdirectory does not exist, and `README.md` is missing from the project root.
- **Where**: Project root and `src/` directory.
- **Why**: The directory layout in `PROJECT.md` lists `README.md` and `src/components/` as part of the codebase. Although the panel files (explorer, editor, console) inside `components/` are planned for future milestones, the directories and documentation should be present in the scaffolding phase.
- **Suggestion**: Create an empty `src/components/` directory (or with placeholder `.gitkeep` files) and add a basic `README.md` documenting the repository.

### [Minor] Finding 3: Discrepancy in `index.html` Location
- **What**: `index.html` is located at the root of the project (`/index.html`), but `PROJECT.md` specifies it is located under `/src/index.html`.
- **Where**: `PROJECT.md` (line 34).
- **Why**: While placing `index.html` at the project root is standard and required for Vite’s default configuration, it conflicts with the directory tree diagram in the documentation.
- **Suggestion**: Update the directory diagram in `PROJECT.md` to reflect that `index.html` is placed at the project root.

### [Minor] Finding 4: Missing `"test"` Script in `package.json`
- **What**: The scripts section of `package.json` has no command defined for running the tests.
- **Where**: `package.json` (line 6-11).
- **Why**: Standardizes project test execution so that developers or CI environments can run `npm run test` or `npm run test:e2e` instead of invoking playwright directly.
- **Suggestion**: Add `"test:e2e": "playwright test -c tests/e2e/config/playwright.config.js"` to `package.json`.

---

## Verified Claims

- **Frontend Build Success** → Verified via `npm.cmd run build` → **PASS** (Produces build files under `dist/` successfully).
- **Tauri Configuration Integration** → Verified via `npm.cmd run tauri info` → **PASS** (Tauri CLI successfully loaded config and parsed plugin mappings for fs, shell, and dialog).
- **Rust Backend Compilation** → Verified via `cargo check` → **FAIL** (Rust compiler/cargo not installed in the workspace environment).
- **Mock App Server Execution** → Verified via `node tests/e2e/mocks/mock-app/server.js` → **FAIL** (Crashes immediately due to ESM `require` mismatch).
- **Playwright Test Suite Execution** → Verified via `npx.cmd playwright test -c tests/e2e/config/playwright.config.js` → **FAIL** (Crashes immediately due to ESM `require` mismatch).

---

## Coverage Gaps

- **Rust Backend Verification** — Risk Level: **MEDIUM** — Recommendation: Install Rustup, Cargo, and Visual Studio MSVC Build Tools in the test environment to permit `cargo check` or `npm run tauri build`. The current verification is dependent on configuration parsing alone since actual compilation cannot be executed.

---

## Unverified Items

- **Rust code correctness** — Cannot verify if `src-tauri/src/main.rs` and `build.rs` compiles successfully because the local system has no Rust compiler.

---
---

# Adversarial Challenge Report

## Challenge Summary

**Overall Risk Assessment**: **MEDIUM**

The scaffolding has been implemented with clean file separation. However, the E2E verification path is completely broken, and there is a risk of configuration/environment drift if the local machine lacks the necessary system-level Rust compilers.

---

## Challenges

### [High] Challenge 1: Broken Test Framework Loop
- **Assumption challenged**: The test track can verify the correctness of the layout milestone.
- **Attack scenario**: Run tests in CI or locally.
- **Blast radius**: The tests fail to start. Developers cannot run any regression checks.
- **Mitigation**: Rename config/specs to `.cjs` or convert them to ES modules.

### [Medium] Challenge 2: Toolchain Dependencies Block Local Dev
- **Assumption challenged**: The desktop application is buildable/runnable locally.
- **Attack scenario**: Developer runs `npm run tauri dev`.
- **Blast radius**: The environment throws errors about missing VS Build Tools/MSVC and rustc.
- **Mitigation**: Install the Rust toolchain and Visual Studio Build Tools, or document the exact Windows dependencies in `README.md`.

### [Medium] Challenge 3: Drift Between Mock App and Real App
- **Assumption challenged**: Tests running against `mock-app` guarantee actual app correctness.
- **Attack scenario**: Main application layout changes.
- **Blast radius**: Playwright tests only point to `tests/e2e/mocks/mock-app/index.html` for layout specs. The tests will pass because the mock app has resizers and collapse buttons, while the *actual* application is completely missing these elements.
- **Mitigation**: Once layout (M2) is implemented, E2E tests must be redirected to point to the actual application port (1420) instead of the Node.js mock server, or the mock app must be deprecated in favor of testing the compiled dist files.

### [Low] Challenge 4: Security - Unset Content Security Policy (CSP)
- **Assumption challenged**: Uncontrolled resources cannot execute inside the shell.
- **Attack scenario**: Application loads Monaco Editor from an external CDN (`cdnjs.cloudflare.com`). An attacker compromises the CDN or injects arbitrary scripts.
- **Blast radius**: Because `"csp": null` is configured in `tauri.conf.json`, Tauri will not restrict script execution, leading to remote code execution (RCE) with OS access via the FS/Shell plugins.
- **Mitigation**: Add a secure Content Security Policy in `tauri.conf.json` that restricts script-src to trusted sources (self and specific CDNs).

---

## Stress Test Results

- **Run Playwright config under ESM** → Expected: Playwright reads config and launches test worker → Actual: `ReferenceError: require is not defined` → **FAIL**
- **Run mock application server under ESM** → Expected: Node launches server on port 5173 → Actual: `ReferenceError: require is not defined` → **FAIL**
- **Build frontend dist bundle** → Expected: Vite builds bundle without errors → Actual: Built in 111ms → **PASS**

---

## Unchallenged Areas

- **Dialog / FS / Shell plugin runtime behaviors** — Cannot test execution flow of capabilities permissions because the app cannot be compiled and run without Rust.
