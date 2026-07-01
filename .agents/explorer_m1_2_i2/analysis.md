# M1 Scaffolding Failure & Fix Strategy Report

## Summary
The M1 milestone failed verification due to a CommonJS/ESM syntax mismatch in `tests/e2e/` (specifically the mock server `server.js` using `require()` under the project's root `"type": "module"`) and missing directory scaffolding, configuration permissions, and npm scripts. This report details our findings and proposes a concrete fix strategy.

---

## Detailed Findings

### 1. CommonJS/ESM Syntax Mismatch in E2E Tests
* **Observed Failure**: Running `node tests/e2e/mocks/mock-app/server.js` fails with:
  ```
  ReferenceError: require is not defined in ES module scope, you can use import instead
  ```
* **Root Cause**: The project root `package.json` specifies `"type": "module"`. Because Node.js searches upwards for the nearest `package.json` to determine module resolution, it interprets `tests/e2e/mocks/mock-app/server.js` as an ES Module. However, `server.js` uses CommonJS `require()` syntax.
* **Impact**: When Playwright runs, it attempts to launch the mock server. The server crashes immediately. Playwright then falls back (via `reuseExistingServer: true` in non-CI environments) to using whatever is already running on port `5173`. When it connects to the project's own dev server (which is blank due to missing scaffolding), the E2E tests fail to find elements (e.g., folder nodes like `demo` in the explorer).
* **Scope Verification**: A PowerShell search across `tests/e2e/` for the `require` keyword confirmed that **only** `tests/e2e/mocks/mock-app/server.js` uses `require`. The configuration file (`playwright.config.js`), fixtures (`helpers/fixtures.js`), page object helper (`helpers/page-object.js`), and all spec files (`tests/e2e/specs/*.js`) are already written in ESM (`import`/`export`) syntax. Therefore, the Auditor's claim that "all E2E files" use CommonJS syntax is incorrect.

### 2. Missing Folders & Scaffolding
* **Observed Failure**: The folder `src/components/` is completely missing from the project tree.
* **Impact**: The UI is unable to render modular React/JS components, resulting in an empty shell.

### 3. Missing `README.md`
* **Observed Failure**: There is no `README.md` at the project root. Only `PROJECT.md` is present.

### 4. Missing Tauri Capabilities
* **Observed Failure**: File system actions like delete, rename, and copy fail in the application.
* **Root Cause**: The Tauri capability configuration `src-tauri/capabilities/default.json` only enables `fs:allow-read`, `fs:allow-write`, `fs:allow-exists`, `fs:allow-mkdir`, and `fs:allow-stat`. The essential permissions `fs:allow-remove`, `fs:allow-rename`, and `fs:allow-copy` are missing.

### 5. Vite Build Absolute Path Issue
* **Observed Failure**: The application built by Vite fails to load properly in Tauri webviews.
* **Root Cause**: Vite defaults to absolute paths for assets (e.g., `/assets/index.js`), which fail to resolve when loaded from local custom protocols in Tauri.
* **Fix**: Adding `base: "./"` in `vite.config.js` configures Vite to output relative paths.

### 6. Missing `test:e2e` NPM Script
* **Observed Failure**: Running `npm run test:e2e` is not possible.
* **Root Cause**: The `"scripts"` block in the root `package.json` lacks a `"test:e2e"` entry.

---

## Proposes Fix Strategy & Exact Configurations

### A. Resolving the CommonJS/ESM Syntax Mismatch
We propose **Option 1** as the cleanest and most modular fix, but detail two other viable options:

#### Option 1: Targeted CommonJS Scope (Recommended)
Create a new file `tests/e2e/mocks/mock-app/package.json` with the following content:
```json
{
  "type": "commonjs"
}
```
* **Rationale**: This limits the CommonJS resolution scope strictly to the mock app folder containing the mock server. Playwright configuration, fixtures, and specs will continue to run correctly as ES Modules under the project's root `"type": "module"`. No spec or helper files need to be modified or renamed.
* **Why not place it in `tests/e2e/`?** Placing `{ "type": "commonjs" }` in `tests/e2e/package.json` forces all specs, config, and helpers to be resolved as CommonJS. Since they use ESM `import` statements, this can cause Node.js loader syntax errors if they are imported or executed outside Playwright's transpiler.

#### Option 2: Convert Mock Server to ESM
Convert `tests/e2e/mocks/mock-app/server.js` to use ES Modules:
```javascript
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 5173;
const PUBLIC_DIR = path.resolve(__dirname);
// ... Rest of the file remains unchanged
```
* **Rationale**: Avoids adding any additional `package.json` files and keeps the entire project tree consistently ESM.

#### Option 3: Rename to `.cjs`
Rename `tests/e2e/mocks/mock-app/server.js` to `server.cjs` and update `tests/e2e/config/playwright.config.js` to run:
`command: 'node tests/e2e/mocks/mock-app/server.cjs'`

---

### B. Exact Configurations for Other Scaffolding Files

#### 1. Project Root `package.json`
Update the `"scripts"` object to include `"test:e2e"`:
```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "tauri": "tauri",
    "test:e2e": "playwright test --config=tests/e2e/config/playwright.config.js"
  }
```

#### 2. `vite.config.js`
Add `base: "./"` to `defineConfig`:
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

#### 3. `src-tauri/capabilities/default.json`
Add the missing permissions to the `"permissions"` array:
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

#### 4. Folder Creation
Create `src/components/` folder and place an empty `.gitkeep` inside it.

#### 5. README Creation
Create `README.md` at the project root explaining the project goals, structure, and running procedures.
