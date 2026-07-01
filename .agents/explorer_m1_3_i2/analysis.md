# M1 Scaffolding Analysis & Fix Strategy Report

## Executive Summary
This report analyzes the verification failures in the Milestone M1 scaffolding of the **Aether AI Desktop IDE Shell** project and provides a concrete fix strategy. The verification failed due to:
1. An ES Module / CommonJS syntax mismatch in the `tests/e2e` directory preventing Playwright test execution.
2. Missing UI components directory `src/components/`.
3. Missing project documentation (`README.md`).
4. Omitted Tauri capabilities (`fs:allow-remove`, `fs:allow-rename`, and `fs:allow-copy`).
5. Missing Vite base path configuration for Tauri asset loading.
6. Missing E2E test script in `package.json`.

This report provides the exact code modifications and structural layout additions to resolve these failures, ensuring compliance with the project rules.

---

## 1. CommonJS/ESM Syntax Mismatch in E2E Tests
### Root Cause
- The project root `package.json` contains `"type": "module"`, forcing Node.js to treat all `.js` files in the project as ES Modules (ESM) by default.
- While Playwright transpiles tests and config files (using ESM `import`/`export`), the mock server file `tests/e2e/mocks/mock-app/server.js` uses CommonJS `require()` syntax (`const http = require('http');`, etc.) and `__dirname` global variables.
- When Playwright starts the webServer with `node tests/e2e/mocks/mock-app/server.js`, Node.js fails with: `ReferenceError: require is not defined in ES module scope`.

### Fix Options
We evaluate two options to resolve this without renaming all spec and helper files:

#### Option A: Place `package.json` in `tests/e2e/` with `{"type": "commonjs"}`
- **How it works**: Placing `tests/e2e/package.json` with `{"type": "commonjs"}` tells Node.js that the entire E2E test directory is CommonJS-based.
- **Implications**: The mock server `server.js` executes correctly using `require()`. However, the helper and spec files (which use ESM `import`/`export` syntax) will be treated as CommonJS by default node execution. Playwright's custom loader will still transpile them, but editor autocompletion or other node tools running in `tests/e2e/` might behave unexpectedly.

#### Option B: Place `package.json` in `tests/e2e/mocks/mock-app/` with `{"type": "commonjs"}` (Recommended)
- **How it works**: Placing `package.json` specifically inside the `tests/e2e/mocks/mock-app/` directory.
- **Implications**: Node.js will execute `server.js` as CommonJS since it finds the local `package.json` with `"type": "commonjs"`. Meanwhile, `tests/e2e/config/playwright.config.js`, specs, and fixtures remain governed by the root `package.json` `"type": "module"`. This maintains clean ESM syntax usage for all playwright configs and test suites without side effects.

### Recommended Content for `tests/e2e/mocks/mock-app/package.json`
```json
{
  "type": "commonjs"
}
```

---

## 2. Capability/Permission Additions in Tauri
### Observation
The `src-tauri/capabilities/default.json` capability file enables some filesystem operations but omits file removal, renaming, and copying. This causes runtime security errors when the frontend attempts these file operations.

### Proposed Fix
Edit `src-tauri/capabilities/default.json` to append the three missing capabilities.

### Exact Content to Add
Insert the following JSON objects into the `"permissions"` array:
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

---

## 3. Vite Base Configuration for Tauri Compatibility
### Observation
Vite defaults to absolute paths (`/assets/...`) for resolved build assets. In a Tauri production build, assets are loaded directly from the local disk/custom protocol (e.g. `tauri://localhost` or `asset://localhost`), which fails with absolute paths.

### Proposed Fix
Add `base: "./"` in `vite.config.js` to force relative paths.

### Updated `vite.config.js`
```javascript
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  envPrefix: ["VITE_", "TAURI_"],
});
```

---

## 4. Scripts in package.json
### Observation
The `package.json` is missing the `test:e2e` execution script, preventing automated runs using `npm run test:e2e`.

### Proposed Fix
Add the `"test:e2e"` script targeting the playwright configuration file.

### Updated `package.json` Scripts Section
```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "tauri": "tauri",
    "test:e2e": "playwright test --config tests/e2e/config/playwright.config.js"
  }
```

---

## 5. Structural Scaffolding Restorations
### A. Missing `src/components/` Folder
The directory `src/components/` needs to be created. To facilitate M2 implementation, the folder should contain stubs for:
- `explorer.js`
- `editor.js`
- `console.js`

### B. Missing `README.md` at Project Root
Create a comprehensive `README.md` to document the repository structure, architecture, and commands.

#### Proposed `README.md` Content
```markdown
# Aether AI Desktop IDE Shell

A modern, high-performance cyberpunk-themed IDE shell integrated with the Aether AI CLI assistant. Built using Tauri 2.0 and Vite with Vanilla JavaScript.

## Architecture

- **Left Panel (File Explorer)**: Queries and manipulates the local workspace using Tauri's fs plugin.
- **Center Panel (Monaco Editor)**: Loads Monaco Editor via CDN, listens to file selection events, and manages file editing and saving.
- **Right Panel (Aether Stream Console)**: Interface to run shell commands. Spawns the `aether-ai` command line tool asynchronously and streams output.

## Project Layout

- `src/` - Frontend UI source code.
  - `components/` - Panel modular UI implementations (`explorer.js`, `editor.js`, `console.js`).
  - `styles/` - Cyberpunk global CSS styling (`theme.css`).
  - `main.js` - Application entry point and global event router.
- `src-tauri/` - Tauri 2.0 Rust backend, configurations, and capabilities permissions.
- `tests/e2e/` - End-to-end integration test suite using Playwright.

## Setup and Commands

### Prerequisites

- Node.js (v18+)
- Rust (Cargo)
- Playwright browsers (run `npx playwright install` if running tests)

### Commands

- **Development Mode**: `npm run dev` or `npm run tauri dev`
- **Build Production Bundle**: `npm run build` or `npm run tauri build`
- **Run E2E Tests**: `npm run test:e2e`
```
