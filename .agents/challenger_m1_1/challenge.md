# Challenge Report: M1 Scaffolding & Capabilities

## Challenge Summary

**Overall risk assessment**: CRITICAL

The scaffolding and configurations set up in Milestone M1 contain several critical configuration bugs and logical mismatches that completely block automated E2E testing and will block directory navigation and file manipulation in subsequent milestones.

---

## Challenges

### [Critical] Challenge 1: ES Module vs CommonJS Syntax Mismatch in Test Suite

- **Assumption challenged**: Assumed that the test suite scripts (configured using CommonJS `require()`) can be run in a project designated as an ES Module (`"type": "module"` in `package.json`).
- **Attack scenario**: Attempting to run Playwright tests (`npx playwright test`) or run the mock server (`node tests/e2e/mocks/mock-app/server.js`) fails instantly with:
  `ReferenceError: require is not defined in ES module scope`
- **Blast radius**: Completely blocks all E2E testing and integration validation. The testing framework is unusable in its current state.
- **Mitigation**: Add a `package.json` file inside the `tests/` or `tests/e2e/` folder with `{ "type": "commonjs" }` to isolate the testing directory's module resolution, or refactor all test code and mock files to use ES Module syntax (`import` / `export`).

### [High] Challenge 2: Incomplete Tauri FS Plugin Capabilities

- **Assumption challenged**: Assumed that the current `default.json` capability definitions are sufficient to support all subsequent filesystem operations needed by the File Explorer (M3) and Editor (M4) panels.
- **Attack scenario**: When the frontend invokes `readDir` (to list directory contents in M3) or `remove`/`rename` (to delete or modify files), the Tauri backend will reject the requests as unauthorized because `fs:allow-read-dir`, `fs:allow-remove`, and `fs:allow-rename` permissions are not defined in the capability configuration.
- **Blast radius**: Directory listing (File Explorer) and file deletion/renaming will be entirely non-functional on the real desktop application runtime, blocking Milestone M3 and subsequent releases.
- **Mitigation**: Add the missing permission blocks to `src-tauri/capabilities/default.json`:
  ```json
  {
    "identifier": "fs:allow-read-dir",
    "allow": [{ "path": "**" }]
  },
  {
    "identifier": "fs:allow-remove",
    "allow": [{ "path": "**" }]
  },
  {
    "identifier": "fs:allow-rename",
    "allow": [{ "path": "**" }]
  }
  ```

### [Medium] Challenge 3: Port and Target App Mismatch in E2E Config

- **Assumption challenged**: Assumed that E2E tests are configured to test the actual application being built, or that the mock app server port aligns with the Vite/Tauri development ports.
- **Attack scenario**: 
  - Vite dev server runs on port `1420` (strictPort: true) (configured in `vite.config.js` and `tauri.conf.json`).
  - Playwright E2E configuration is set to `http://localhost:5173` and spins up the mock server on port `5173` (configured in `tests/e2e/config/playwright.config.js` and `tests/e2e/mocks/mock-app/server.js`).
  - Playwright tests only test the mock app (`tests/e2e/mocks/mock-app/index.html`) rather than the real application code under `src/` and `index.html`.
- **Blast radius**: The test suite runs against a separate mock app copy rather than the actual frontend code. Real application changes are not tested or validated by the E2E test suite.
- **Mitigation**: Realign ports to `1420` and redirect Playwright configurations to serve and test the actual Vite built frontend, rather than a separate mock app directory.

### [Low] Challenge 4: Missing npm Scripts for Testing

- **Assumption challenged**: Assumed that developers have standard NPM scripts to run the E2E tests.
- **Attack scenario**: Playwright is added to `devDependencies`, but there is no `"test"` or `"test:e2e"` script in `package.json` to execute it.
- **Blast radius**: Developers must type manual, complex CLI commands (e.g. `npx playwright test --config=tests/e2e/config/playwright.config.js`) to run tests, increasing friction.
- **Mitigation**: Add a `"test"` script to `package.json`:
  ```json
  "scripts": {
    ...
    "test": "playwright test --config=tests/e2e/config/playwright.config.js"
  }
  ```

---

## Stress Test Results

| Scenario | Expected Behavior | Actual/Predicted Behavior | Pass/Fail |
|---|---|---|---|
| Run Playwright configuration check | Configuration loads and parses | Crashes with `ReferenceError: require is not defined` | **FAIL** |
| Spin up E2E mock server | Server starts and binds to port `5173` | Crashes with `ReferenceError: require is not defined` | **FAIL** |
| Verify Vite build output directory | Outputs build to `dist/` | Outputs to `dist/`, which matches `../dist` in `tauri.conf.json` | **PASS** |
| Compare port configurations | Unified port across Dev URL and Tests | Mismatch: Dev URL is `1420`, Test baseURL is `5173` | **FAIL** |
| Inspect filesystem capabilities | All necessary file capabilities present | Missing `fs:allow-read-dir`, `fs:allow-remove`, `fs:allow-rename` | **FAIL** |

---

## Unchallenged Areas

- **Native Compilation / Cargo Build**: Not challenged due to Rust/Cargo not being installed on the local system environment. However, configuration inspection and Vite building are sufficient to verify layout and capabilities.
