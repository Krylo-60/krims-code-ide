# Forensic Audit & Scaffolding Fix Strategy Report

## Executive Summary
Milestone M1 verification failed due to ESM/CommonJS integration conflicts under the Playwright E2E test harness and five layout/configuration deficiencies. This report details the root causes and provides a clean, zero-refactoring fix strategy to resolve the integration issues.

---

## 1. Analysis of Findings

### Finding 1: E2E Test Suite & Mock Server Mismatch
*   **Observation**:
    *   Root `package.json` specifies `"type": "module"`.
    *   The E2E WebServer script `tests/e2e/mocks/mock-app/server.js` uses CommonJS `require()` syntax:
        ```javascript
        const http = require('http');
        const fs = require('fs');
        const path = require('path');
        ```
    *   Running the Playwright suite results in:
        `ReferenceError: require is not defined in ES module scope`
    *   All E2E helper and spec files (e.g. `tests/e2e/config/playwright.config.js`, `tests/e2e/helpers/fixtures.js`, and `tests/e2e/specs/*.spec.js`) are written using modern ES Module `import`/`export` syntax.
*   **Logic Chain**:
    *   Under Node.js rules, any `.js` file is loaded as an ES Module if the nearest ancestor `package.json` contains `"type": "module"`.
    *   Since there is no `package.json` inside the `tests/` tree, `tests/e2e/mocks/mock-app/server.js` resolves to the root `package.json` and is treated as ESM, which crashes because it contains `require()`.
    *   If we placed a `package.json` with `"type": "commonjs"` at the root of `tests/e2e/`, the ESM spec files and helpers would then fail because Node.js would attempt to run them as CommonJS, resulting in `Cannot use import statement outside a module` errors.
    *   Therefore, the correct scoped solution is to place a `package.json` with `{"type": "commonjs"}` strictly inside `tests/e2e/mocks/mock-app/` to override the ESM type for the mock server *only*, leaving all ESM specs and config files unaffected.

### Finding 2: Missing `src/components/` Folder
*   **Observation**: `src/` directory only contains `main.js` and `styles/`. The folder `src/components/` is entirely missing.
*   **Logic Chain**: Create the directory `src/components/` with a placeholder `.gitkeep` to satisfy project layout integrity.

### Finding 3: Missing `README.md`
*   **Observation**: No `README.md` exists at the workspace root.
*   **Logic Chain**: Scaffolding guidelines require a `README.md` detailing project structure, setup, and testing commands. Propose a new `README.md` at root.

### Finding 4: Missing capabilities in `capabilities/default.json`
*   **Observation**: `src-tauri/capabilities/default.json` only grants read, write, exists, mkdir, and stat permissions for `fs`. It lacks:
    *   `fs:allow-remove`
    *   `fs:allow-rename`
    *   `fs:allow-copy`
*   **Logic Chain**: The lack of these capabilities will block frontend operations to delete, rename, or copy files. We must add these capability blocks.

### Finding 5: Vite Build Issue (Absolute Paths)
*   **Observation**: `vite.config.js` does not specify `base`. By default, Vite outputs absolute paths (e.g. `/assets/...`) in built assets, which breaks inside Tauri's custom file-protocol-based runtime.
*   **Logic Chain**: Adding `base: "./"` tells Vite to emit relative asset paths, fixing compatibility.

### Finding 6: Missing `test:e2e` Script
*   **Observation**: `package.json` contains scripts for dev, build, preview, and tauri, but no script to execute the Playwright tests.
*   **Logic Chain**: Add `"test:e2e": "playwright test --config=tests/e2e/config/playwright.config.js"` under the scripts section.

---

## 2. Proposed Changes

### Proposal A: Mock App package.json (New File)
*   **Target Path**: `tests/e2e/mocks/mock-app/package.json`
*   **Content**:
```json
{
  "type": "commonjs"
}
```
*   **Rationale**: Targets node execution for `server.js` without breaking ESM specs and helper files.

### Proposal B: Scaffolding Directory and Files
*   **Target Path**: `src/components/.gitkeep` (Empty file)
*   **Target Path**: `README.md` (Standard project readme, matching `proposed_README.md`)

### Proposal C: Code Patch
*   **Target Path**: `changes.patch` (Includes modifications to `package.json`, `vite.config.js`, and `capabilities/default.json`)
```
[refer to changes.patch for detailed diff]
```
