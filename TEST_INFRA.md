# Krims Code Desktop IDE — E2E Test Infrastructure (`TEST_INFRA.md`)

This document outlines the testing philosophy, features inventory, test architecture, and coverage thresholds for the Krims Code Desktop IDE.

---

## 1. Testing Philosophy
E2E testing for Tauri desktop shells faces two major bottlenecks: slow native Rust compilations and the complexity of orchestrating native window wrappers headlessly on CI. 

Our philosophy resolves this via **Decoupled Opaque-Box E2E Testing**:
1. **Host-Level Isolation**: We serve the frontend application (or mockup app representing the components) on a local server.
2. **IPC Interception**: We intercept and mock the Tauri 2.0 IPC gateway (`invoke` and event system) at the browser boundary using Playwright's `page.addInitScript`.
3. **Simulated Statefulness**: We implement an in-memory Virtual Filesystem (VFS) and command process spawning simulator inside the browser context, eliminating external OS dependencies while validating full user workflows.

This gives us sub-second test runs, deterministic stream simulations, and reliable headless verification on standard browsers.

---

## 2. Features Inventory

Our test suite is structured around 4 major frontend features:
1. **UI Layout & Cyberpunk Theme**: Enforces grid-template rendering, border accents, collapse/expand panels, resizer dragging, constraints (min/max widths), and cyberpunk styling variable preservation.
2. **File Explorer (Left Panel)**: Visualizes directory structures, node expands/collapses, new file prompts, indentation wrapping, and emits `file-selected` events.
3. **Monaco Editor (Center Panel)**: Listens for file selections, loads contents, saves changes with `Ctrl+S`, highlights syntax, blocks binary file formats, prompts reload alerts for disk conflicts, and alerts on write failures.
4. **Krims Code Stream Console (Right Panel)**: Spawns the `krims-code` CLI, streams command output, displays spinner/busy status, captures stderr errors, terminates process execution on demand, escapes shell arguments, and maintains command history.

---

## 3. Test Architecture

The folder layout is structured as follows:
```
tests/
└── e2e/
    ├── config/
    │   └── playwright.config.js    # Playwright configuration, local server bootstrapping
    ├── mocks/
    │   ├── tauri-mock.js           # Tauri IPC, FS, Shell, and Event mocking
    │   └── mock-app/               # Sandbox application for E2E verification
    │       ├── index.html
    │       ├── app.js
    │       ├── theme.css
    │       └── server.cjs          # Lightweight Node HTTP file server
    ├── helpers/
    │   ├── fixtures.js             # Custom page fixture injecting tauri-mock
    │   └── page-object.js          # POM abstracting DOM locators and operations
    └── specs/
        ├── layout.spec.js          # UI & styling specs (10 tests)
        ├── explorer.spec.js        # File explorer tree specs (10 tests)
        ├── editor.spec.js          # Editor loading, dirty tab, and save specs (10 tests)
        ├── console.spec.js         # Shell command, streaming, and piping specs (10 tests)
        ├── cross-feature.spec.js   # Pairwise features synchronization (6 tests)
        └── scenarios.spec.js       # End-to-end developer workflows (4 tests)
```

### Components
- **Tauri Mock (`tauri-mock.js`)**: Replaces `window.__TAURI_INTERNALS__.invoke` to route FS plugin actions to an in-memory VFS store and shell plugin actions to an asynchronous prompt streams spawner.
- **Page Object Model (`page-object.js`)**: Encapsulates locator queries (`#explorer-panel`, `#monaco-textarea`, `#console-input`, etc.) and abstract workflows (e.g. `typeInConsole`, `selectFile`).
- **Playwright Fixtures (`fixtures.js`)**: Extends Playwright's base test to automatically inject the VFS mock script into browser initialization and provides a `tauriEmitter` test helper to simulate Tauri events.

---

## 4. Coverage Thresholds & Hardening

We target **100% feature coverage** over the 50-test-case checklist:
- **Tier 1 (Happy Paths)**: 20 tests verifying essential features.
- **Tier 2 (Boundary Limits)**: 20 tests verifying errors, constraints, overflows, Unicode characters, and stress testing.
- **Tier 3 (Pairwise States)**: 6 tests verifying cross-panel messaging and visual syncs.
- **Tier 4 (Developer Scenarios)**: 4 tests verifying real-world workflow loops (e.g., Code-Run, AI Refactor, disk conflict resolution).
