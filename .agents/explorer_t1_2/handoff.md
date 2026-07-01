# Handoff Report — E2E Test Suite Design

This handoff report outlines the comprehensive E2E test suite design and mocking strategy for the Aether AI Desktop IDE, fulfilling the requirements for the E2E Testing Track (T1).

---

## 1. Observation

### Workspace State & Project Scope
We inspected the workspace root directory `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide` which contains:
- `PROJECT.md`: Defines the architecture, code layout, interface contracts, and implementation milestones.
- `.agents/`: Contains folders for orchestrators and active subagents (such as ours).

From `PROJECT.md` (lines 3-14):
> "The Aether AI Desktop IDE is built as a Tauri 2.0 desktop shell wrapping a Vite + Vanilla JS frontend. It interfaces with the local file system and execution environment through Tauri plugins.
> 1. Left Panel (File Explorer): Queries the local file system via @tauri-apps/plugin-fs to list files and folders. Emits file selection events.
> 2. Center Panel (Monaco Editor): Listens for file selection events. Reads file content via @tauri-apps/plugin-fs, loads it into Monaco Editor with syntax highlighting, and saves edits back to the file system.
> 3. Right Panel (Aether Stream Console): Manages terminal-style text input. On submit, spawns aether-ai --prompt "<input>" asynchronously using @tauri-apps/plugin-shell Command API. Streams stdout and stderr back to the console output container.
> 4. Theme Configuration: CSS custom properties enforcing the cyberpunk color scheme:
>    - Base Background: #060608
>    - Accent Color: #00ffcc
>    - Text Color: #ffffff"

### Proposed Code Files
To support this E2E test design, we have written the following proposed configuration and code mocks in our agent folder:
- `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\explorer_t1_2\proposed_tauri-mock.js`
- `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\explorer_t1_2\proposed_playwright.config.js`
- `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\explorer_t1_2\proposed_fixtures.js`

---

## 2. Logic Chain

1. **Decoupled E2E Testing**: Running tests on the compiled Tauri executable is valuable but slow (Rust compilation takes minutes) and difficult to configure headlessly on CI. Therefore, we propose testing the frontend web app on a local Vite dev server (`http://localhost:5173`) with a mock Tauri IPC layer injected into the browser context. This allows sub-second test execution, instant feedback, and clean isolation of frontend concerns from Rust issues.
2. **Interception via `page.addInitScript`**: Tauri's frontend client library (`@tauri-apps/api`) communicates with the Rust backend via `window.__TAURI_INTERNALS__.invoke` and the lower-level event dispatchers. By defining a custom Playwright fixture that injects a mocking layer (`tauri-mock.js`) before any client script runs, we can intercept all file system (`plugin:fs`) and shell (`plugin:shell`) IPC calls.
3. **Virtual Filesystem (VFS)**: To mock file operations (`read_text_file`, `write_text_file`, `read_dir`), we implement a key-value store in JavaScript (`virtualFs`) representing a mock project structure. The mock FS matches the expected structure of Tauri's plugin commands.
4. **Shell Command Stream Simulation**: To test the Aether Stream Console, the mock interceptor for `plugin:shell|spawn` captures the command argument (`--prompt "<input>"`), spawns a mock process identifier (`pid`), and schedules asynchronous intervals. These intervals dispatch simulated line-by-line streaming responses (stdout/stderr events) to mimic the actual `aether-ai` CLI output.
5. **Coverage Tiers**: To guarantee comprehensive coverage, we structured a checklist of 50 test cases divided into:
   - **Tier 1 (Feature Coverage)**: Validating essential happy-path behaviors of each of the 4 features.
   - **Tier 2 (Boundary & Corner Cases)**: Checking failure recovery, limits, error paths, and special inputs.
   - **Tier 3 (Cross-Feature Combinations)**: Testing event-driven interactions between panels (e.g. Explorer selection loading in Monaco Editor).
   - **Tier 4 (Real-World Application Scenarios)**: Simulating multi-step developer workflows and data sync conflicts.

---

## 3. Caveats

- **Rust Backend Excluded**: This test design does not run the Rust backend. Any backend-specific crashes or Rust configuration issues (e.g., misconfigured `capabilities/default.json`) must be checked by the implementation sub-orchestrator using standard Rust unit tests or a native Tauri E2E test suite (e.g., Tauri's Webdriver interface).
- **Vite Server Port**: The Playwright configuration assumes the Vite dev server runs on `http://localhost:5173`. If the port is occupied, the configuration should be updated or set to use a dynamic port.
- **Monaco Editor Initialization**: Monaco Editor loaded via CDN can sometimes experience network delays in tests. The test cases assume standard loading, and our page object should use `page.waitForFunction` or wait for Monaco elements to be fully available before executing text entry.

---

## 4. Conclusion

We have designed a complete, robust, and highly maintainable Playwright E2E test suite architecture. We have written the proposed configuration files and mocking scripts in our agent folder, and we have compiled a 50-test checklist. This suite can be directly integrated by the worker agents.

---

## 5. Verification Method

Once implemented, the E2E test suite can be executed using the following commands:
1. **Install dependencies**: `npm install -D @playwright/test`
2. **Run E2E tests**: `npx playwright test -c tests/e2e/config/playwright.config.js`
3. **View HTML test reports**: `npx playwright show-report tests/e2e/reports/html-report`

The implementation agent can verify the mocking system by running the dev server (`npm run dev`) with the mock script manually injected in `index.html` to verify visual feedback.

---

## 6. Test Infrastructure Layout Proposal

We recommend the following folder structure inside the root directory:

```
├── tests/
│   └── e2e/
│       ├── config/
│       │   └── playwright.config.js    # Playwright configuration (contains webServer, browsers, etc.)
│       ├── mocks/
│       │   └── tauri-mock.js           # Tauri IPC / FS / Shell mocks injected via init script
│       ├── helpers/
│       │   ├── fixtures.js             # Playwright custom fixtures (page overriding + event emitting)
│       │   └── page-object.js          # Page Object Model abstracting CSS selectors & helper actions
│       └── specs/
│           ├── layout.spec.js          # Tier 1 & 2 tests for UI Layout & Cyberpunk Theme
│           ├── explorer.spec.js        # Tier 1 & 2 tests for File Explorer (Left Panel)
│           ├── editor.spec.js          # Tier 1 & 2 tests for Monaco Editor (Center Panel)
│           ├── console.spec.js         # Tier 1 & 2 tests for Aether Stream Console (Right Panel)
│           ├── cross-feature.spec.js   # Tier 3 tests for pairwise combinations
│           └── scenarios.spec.js       # Tier 4 tests for real-world user flows
```

---

## 7. Comprehensive E2E Test Cases Checklist (50 Tests)

### Tier 1: Feature Coverage (Happy Paths)
*Verifies basic user actions and layout requirements.*

| Test ID | Feature | Test Case Name | Steps | Expected Outcome |
|---|---|---|---|---|
| **E2E-T1-01** | UI Layout & Theme | 3-Panel Layout Rendering | 1. Load app.<br>2. Query grid layout panels. | Left, Center, and Right panels are visible simultaneously. |
| **E2E-T1-02** | UI Layout & Theme | Cyberpunk Colors Verification | 1. Load app.<br>2. Verify background & border colors. | Background is `#060608`, border color is `#00ffcc`. |
| **E2E-T1-03** | UI Layout & Theme | Resizer Handle Dragging | 1. Drag the left resizer handle rightwards.<br>2. Verify panel widths. | Left Panel width increases; Center Panel width shrinks. |
| **E2E-T1-04** | UI Layout & Theme | Header Status Indicators | 1. Check top header.<br>2. Verify title and system online indicator. | Header shows "Aether AI Desktop IDE" with green status light. |
| **E2E-T1-05** | UI Layout & Theme | CSS Theme Variables | 1. Query root CSS variables. | `--base-bg` is `#060608` and `--accent-color` is `#00ffcc`. |
| **E2E-T1-06** | File Explorer | Render Directory Tree | 1. Load app.<br>2. Check left panel list. | Project root files (`index.html`, `src/`, etc.) render in tree. |
| **E2E-T1-07** | File Explorer | Expand Directory Nodes | 1. Click on folder node `/src`.<br>2. Check for child nodes. | Sub-files `main.js` and `explorer.js` are displayed. |
| **E2E-T1-08** | File Explorer | Collapse Directory Nodes | 1. Click expanded `/src` folder node.<br>2. Verify child items. | Children are hidden; folder icon transitions to collapsed state. |
| **E2E-T1-09** | File Explorer | Select File Event Trigger | 1. Click on `main.js`.<br>2. Monitor event listener. | Emits `file-selected` event with payload `{ filePath: '/project/src/main.js' }`. |
| **E2E-T1-10** | File Explorer | Refresh File List | 1. Add file to virtual FS.<br>2. Click Refresh button. | The new file immediately appears in the explorer list. |
| **E2E-T1-11** | Monaco Editor | Content Loading on Select | 1. Select `index.html`.<br>2. Check Monaco value. | Editor displays the HTML boilerplate text. |
| **E2E-T1-12** | Monaco Editor | Text Editing Buffer | 1. Focus editor.<br>2. Type "<!-- Edited -->". | Editor content updates and displays the typed string. |
| **E2E-T1-13** | Monaco Editor | Save Operation (Ctrl+S) | 1. Type changes.<br>2. Trigger Ctrl+S. | Tauri FS `writeTextFile` is called; content matches modifications. |
| **E2E-T1-14** | Monaco Editor | Unsaved Changes State | 1. Edit text. | Tab header shows "dirty" indicator (neon dot or asterisk). |
| **E2E-T1-15** | Monaco Editor | Syntax Highlighting Toggle | 1. Open `index.html` (verify HTML mode).<br>2. Open `theme.css`. | Syntax highlighting styles shift from HTML rules to CSS rules. |
| **E2E-T1-16** | Aether Console | Console UI Rendering | 1. Load app.<br>2. Inspect right panel. | Terminal log display and bottom command input are visible. |
| **E2E-T1-17** | Aether Console | Command Submission (Stdout) | 1. Type "help" in console.<br>2. Press Enter. | Console spawns `aether-ai` and streams stdout help info. |
| **E2E-T1-18** | Aether Console | Active Process Loading State | 1. Submit prompt.<br>2. Check console during run. | Input is disabled; neon indicator pulses indicating streaming. |
| **E2E-T1-19** | Aether Console | History Traversal (Arrow Keys) | 1. Enter "cmd1", then "cmd2".<br>2. Press Up Arrow twice. | Input box is populated with "cmd1", then "cmd2" on Down Arrow. |
| **E2E-T1-20** | Aether Console | Console Clear | 1. Submit command to generate output.<br>2. Click Clear button. | Console terminal log text container is emptied. |

---

### Tier 2: Boundary & Corner Cases
*Verifies resilience under errors, extreme inputs, and visual constraints.*

| Test ID | Feature | Test Case Name | Steps | Expected Outcome |
|---|---|---|---|---|
| **E2E-T2-01** | UI Layout & Theme | Ultra-Narrow Window Limits | 1. Resize window to 600px width. | Panels maintain minimum widths; no overlap or layout break. |
| **E2E-T2-02** | UI Layout & Theme | Max Left Panel Size Constraint | 1. Drag Left Panel resizer past 50% width. | Panel width halts at 40% (resizer constraint boundary). |
| **E2E-T2-03** | UI Layout & Theme | Double-Click Resizer Reset | 1. Resize panels to random width.<br>2. Double-click handle. | Panels snap back to default layout splits (e.g. 20/60/20). |
| **E2E-T2-04** | UI Layout & Theme | Font Fallback Verification | 1. Mock missing system terminal font. | Font styles fall back gracefully to monospace without visual bug. |
| **E2E-T2-05** | UI Layout & Theme | Text Contrast Compliance | 1. Analyze foreground/background contrast. | High-contrast neon text meets AAA requirements against `#060608`. |
| **E2E-T2-06** | File Explorer | Deeply Nested Folder Indent | 1. Mock 10 levels of folders.<br>2. Expand all nested directories. | Inset paddings increase correctly; no horizontal layout breaking. |
| **E2E-T2-07** | File Explorer | Empty Folder Placeholder | 1. Expand folder with no files inside. | Panel displays "(empty folder)" in muted text. |
| **E2E-T2-08** | File Explorer | Special Characters in Filenames | 1. Create file `draft! @#$ %^&*()_+.js`.<br>2. Click file. | Emits exact path; Monaco Editor opens it successfully. |
| **E2E-T2-09** | File Explorer | Directory Permissions Failure | 1. Mock permission error on `read_dir`. | Toast or alert dialog pops up: "Permission Denied". |
| **E2E-T2-10** | File Explorer | Large Folder Rendering Performance | 1. Mock directory with 500 files.<br>2. Expand folder. | Renders rapidly; no freeze; scrollbars appear correctly. |
| **E2E-T2-11** | Monaco Editor | Binary File Blocking | 1. Select mock `image.png` file. | Monaco editor blocks input and shows "Binary file cannot be read". |
| **E2E-T2-12** | Monaco Editor | Save Empty File | 1. Clear all code.<br>2. Press Save. | Saves empty file content; does not crash; FS updates. |
| **E2E-T2-13** | Monaco Editor | Tab Switching Memory Retention | 1. Edit `main.js` (do not save).<br>2. Switch to `theme.css`.<br>3. Return to `main.js`. | Edited content is retained in memory buffer (unsaved changes dot). |
| **E2E-T2-14** | Monaco Editor | Read File Failure Recovery | 1. Mock file read failure on selection. | Displays error overlay "Failed to load file. [Retry]". |
| **E2E-T2-15** | Monaco Editor | 1MB File Loading and Scroll | 1. Select 1MB text file.<br>2. Trigger scroll. | Loads with spinner; stays responsive during heavy scrolling. |
| **E2E-T2-16** | Aether Console | Empty Prompt Submission | 1. Press Enter with empty input. | Command is not spawned; console remains idle. |
| **E2E-T2-17** | Aether Console | Command Failure (Stderr Stream) | 1. Submit "trigger error". | Errors stream to log in red styling; status becomes error. |
| **E2E-T2-18** | Aether Console | Force Terminate (Ctrl+C) | 1. Submit long-running prompt.<br>2. Click Stop/Ctrl+C. | Process is killed; status returns to idle; terminates early. |
| **E2E-T2-19** | Aether Console | Shell Injection Safety | 1. Submit `aether-ai --prompt "; rm -rf /"`. | Prompt string is escaped; does not execute nested commands. |
| **E2E-T2-20** | Aether Console | Log Buffer Overflow Scroll | 1. Mock 10,000 output lines. | Old console output lines are trimmed; terminal scrolls to bottom. |

---

### Tier 3: Cross-Feature Combinations (Pairwise Coverage)
*Tests event-driven communication and cross-panel state synchronization.*

| Test ID | Interaction | Test Case Name | Steps | Expected Outcome |
|---|---|---|---|---|
| **E2E-T3-01** | Explorer ➔ Editor | Selection State Synchronization | 1. Click a file in the tree. | `file-selected` event triggers; Monaco Editor updates title and loads content. |
| **E2E-T3-02** | Editor ➔ Explorer | Save Changes Visual Indicators | 1. Edit code (dirty dot active).<br>2. Press Save. | File explorer is refreshed; Monaco dirty dot disappears. |
| **E2E-T3-03** | Console ➔ Explorer | Output Code Creation Sync | 1. Submit code generation prompt.<br>2. Mock writes new file `/project/app.js`. | New file immediately displays in the explorer tree. |
| **E2E-T3-04** | Editor ➔ Explorer | Unsaved Changes Navigation Modal | 1. Edit code.<br>2. Click different file in Explorer. | Confirms with modal: "Unsaved changes. Discard or Save?". |
| **E2E-T3-05** | Console ➔ Layout | Global Theme Broadcast Toggle | 1. Toggle theme via Console command. | CSS custom variables update; all three panels apply new style. |

---

### Tier 4: Real-World Application Scenarios
*End-to-End integration scenarios representing developers working in Aether IDE.*

#### E2E-T4-01: Full Feature Development Loop
1. **Steps**:
   - User loads Aether AI IDE.
   - User expands Left Panel tree and clicks `src/main.js`.
   - Monaco Editor loads content. User appends a new function `function testCore() { return true; }`.
   - User triggers Save (Ctrl+S).
   - User moves cursor to Right Panel Console, inputs: `aether-ai --prompt "validate src/main.js"`, and clicks Send/Enter.
   - Console displays loading state, then streams validation results.
2. **Assertion**: Verify file content in virtual FS updates, terminal streams stdout, and UI indicators update correctly.

#### E2E-T4-02: Workspace Initialization Scaffolding Flow
1. **Steps**:
   - User loads Aether AI IDE with an empty virtual workspace.
   - File explorer shows empty workspace message.
   - User types `init workspace` into Aether Stream Console and submits.
   - Console streams scaffolding files generation logs.
   - Mock FS populates default workspace structure (`index.html`, `src/main.js`, `package.json`).
2. **Assertion**: Verify Left Panel automatically displays folder nodes, and Monaco Editor loads `index.html` on scaffolding completion.

#### E2E-T4-03: External File Conflict & Reloading
1. **Steps**:
   - User opens `src/main.js` in Monaco Editor.
   - The test runner modifies `src/main.js` directly on disk (updates VFS state) and emits a file update trigger.
   - Application displays reload dialog overlay: "File has changed on disk. Reload?".
   - User clicks "Reload".
2. **Assertion**: Verify Monaco Editor reloads and displays the updated disk content, preserving styling.

#### E2E-T4-04: Console Command Line Error to Editor Redirection
1. **Steps**:
   - User executes `aether-ai --prompt "build"` in Console.
   - Mock streams build errors to stderr: `[Error] Syntax error in src/main.js at line 3`.
   - User clicks the error log line in the Console.
2. **Assertion**: Verify Monaco Editor automatically navigates cursor to `src/main.js` and scrolls to line 3, highlighting the line.

#### E2E-T4-05: Global Search and Replace in Codebase
1. **Steps**:
   - User types `find "Welcome"` in the Console input.
   - Console streams search results: `src/main.js:1: console.log("Welcome...");`.
   - User clicks the search result entry.
2. **Assertion**: Verify File Explorer node for `main.js` is selected and Monaco Editor opens `main.js` with "Welcome" highlighted.
