# Adversarial Stress-Test Report - Milestone M1 Configuration

This report presents an adversarial review of the scaffolding and configuration setup of Milestone M1 for the Aether AI Desktop IDE Shell.

## Challenge Summary

**Overall risk assessment**: HIGH

Several critical configuration defects were found during stress-testing that would block subsequent development phases and test execution:
1. **E2E Test Execution Defect (High)**: A module resolution mismatch prevents Node/Playwright from running the E2E tests because of conflicting ESM and CommonJS definitions.
2. **Missing Granular FS Capabilities (Medium)**: File operations critical to the File Explorer (delete, rename, copy) are omitted from Tauri's capabilities list and will trigger permission errors at runtime.
3. **Absolute Asset Paths in Build (Low)**: Vite's default absolute asset path resolving may cause resource load failure on platforms/contexts where Tauri falls back to file protocols.
4. **Missing NPM Test Script (Low)**: `package.json` contains no script wrapper to run Playwright E2E tests.

---

## Challenges

### [High] Challenge 1: ESM/CommonJS Mismatch Blocks E2E Test Suite Execution

- **Assumption challenged**: Playwright tests can be run using CommonJS syntax (`require`/`module.exports`) inside a project configured with `"type": "module"`.
- **Attack scenario**: Running `npx playwright test -c tests/e2e/config/playwright.config.js` fails immediately with the following error:
  ```
  ReferenceError: require is not defined in ES module scope, you can use import instead
  This file is being treated as an ES module because it has a '.js' file extension and 'package.json' contains "type": "module".
  ```
- **Blast radius**: Completely blocks execution of all Playwright E2E tests (Milestone M5 / E2E Track T1).
- **Mitigation**: 
  1. Add a nested `package.json` inside the `tests/e2e` directory containing `{"type": "commonjs"}`. This forces Node to treat all `.js` files under the `tests/e2e/` folder as CommonJS.
  2. Alternatively, rename `playwright.config.js` and all spec/helper files to `.cjs` (e.g., `playwright.config.cjs`).

### [Medium] Challenge 2: Missing Granular FS Capability Permissions in default.json

- **Assumption challenged**: The list of FS permissions in `default.json` (`allow-read`, `allow-write`, `allow-exists`, `allow-mkdir`, `allow-stat`) covers all frontend operations.
- **Attack scenario**: The frontend attempts to delete a file (`remove`) or rename a file (`rename`) in the File Explorer. Tauri's Rust backend blocks the commands and throws a runtime permission error.
- **Blast radius**: Blocks subsequent Milestone M3 (File Explorer Integration) from implementing complete file management (deletions, renames, copying). Under Tauri 2.0's strict permissions model, `allow-write` does not cover `remove`, `rename`, or `copy`.
- **Mitigation**: Add the following capabilities with path scopes to `src-tauri/capabilities/default.json`:
  ```json
  {
    "identifier": "fs:allow-remove",
    "allow": [{ "path": "**" }]
  },
  {
    "identifier": "fs:allow-rename",
    "allow": [{ "path": "**" }]
  },
  {
    "identifier": "fs:allow-copy",
    "allow": [{ "path": "**" }]
  }
  ```

### [Low] Challenge 3: Absolute Asset Paths in Built Frontend Bundle

- **Assumption challenged**: Vite's default absolute asset path prefix (`/`) is safe for desktop Tauri shells on all host environments.
- **Attack scenario**: If Tauri's custom asset protocol fails to load or falls back to a filesystem-based protocol (e.g., `file://`), absolute paths starting with `/` will resolve to the filesystem root (e.g. `C:\assets\...`), causing style and script load failures.
- **Blast radius**: The application loads as a blank window.
- **Mitigation**: Configure `"base": ""` or `"base": "./"` in `vite.config.js` to output relative, protocol-agnostic asset paths (e.g., `./assets/index.js`).

### [Low] Challenge 4: Missing NPM Test Command in package.json

- **Assumption challenged**: Developers can run E2E tests using custom/manual commands.
- **Attack scenario**: Running `npm test` or `npm run test` fails with a "missing script" error.
- **Blast radius**: Minor friction in Developer Experience (DX) and CI/CD pipelines.
- **Mitigation**: Add a `"test": "playwright test -c tests/e2e/config/playwright.config.js"` script to the `package.json` file.

---

## Stress Test Results

| Scenario | Expected Behavior | Actual Behavior | Pass/Fail |
|---|---|---|---|
| **Vite Production Build** | Compiles assets successfully into `dist/` matching Tauri's `frontendDist` | Compiled successfully in 90ms. Target directory is `dist/` matching `frontendDist` | **Pass** (with path warning) |
| **E2E Test Execution** | Runs the Playwright specs against the mock app | Fails immediately: `ReferenceError: require is not defined` | **Fail** |
| **Port Configuration Sync** | Vite server port matches Tauri's devUrl port | Both are configured to port `1420` exactly | **Pass** |
| **Mock Server Port Sync** | Playwright baseURL matches Mock Server port | Both are configured to port `5173` exactly | **Pass** |
| **Tauri FS Capabilities** | Permissions allow file reading, editing, deleting, and renaming | Missing delete (`remove`), rename, and copy permissions | **Fail** |

---

## Unchallenged Areas

- **Rust Backend Compilation & Execution**: Not challenged. The environment does not have the Rust compiler (`rustc` / `cargo`) installed or configured in the system PATH.
- **Frontend Runtime inside Tauri**: Not challenged. Since the Tauri binary cannot be compiled locally without the Rust toolchain, window initialization and runtime IPC could not be observed directly.
