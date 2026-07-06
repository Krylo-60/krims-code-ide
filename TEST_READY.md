# Krims Code Desktop IDE — Test Verification Matrix (`TEST_READY.md`)

This document attests to the readiness, commands, and coverage checklist of the E2E test suite. All 50 tests are fully implemented, verified, and passing.

---

## 1. Test Command

To execute the test suite in headless mode with automated web server orchestration, run:
```bash
npx playwright test -c tests/e2e/config/playwright.config.js
```

To view the generated HTML report:
```bash
npx playwright show-report tests/e2e/reports/html-report
```

---

## 2. Coverage Table

| Component / Tier | Features Covered | Targets Checked | Status |
|---|---|---|---|
| **Tier 1: Feature Coverage** | Happy path workflows for Layout, Explorer, Editor, and Console | 20 / 20 | PASS |
| **Tier 2: Boundary & Corner Cases** | Edge cases, window limits, deep nesting, Unicode, huge files, errors, escapes | 20 / 20 | PASS |
| **Tier 3: Cross-Feature Pairwise** | Interactive integrations between all panel components | 6 / 6 | PASS |
| **Tier 4: Real-World Scenarios** | Multi-step development loops, conflict resolutions, theme mappings | 4 / 4 | PASS |
| **Total Suite** | **Comprehensive Opaque-Box E2E Testing** | **50 / 50** | **PASS (100%)** |

---

## 3. Comprehensive Feature Checklist (50/50 Tests)

### Tier 1: Feature Coverage (Happy Paths)
- [x] **F1-TC01: Initial Layout Visibility**: 3 panels render on launch.
- [x] **F1-TC02: Theme Custom Properties**: Theme variables resolve to `#060608` (bg) and `#00ffcc` (accent).
- [x] **F1-TC03: Left Resizer Handle Drag**: Dragging Left Resizer updates panel widths.
- [x] **F1-TC04: Toggle Panel Visibility Buttons**: Left and Right panel collapse buttons toggle visibility.
- [x] **F1-TC05: Monospace Font Selection**: Custom fonts fall back to monospace stack.
- [x] **F2-TC01: Render Root Directories**: Renders directory nodes inside root.
- [x] **F2-TC02: Node Expansion/Collapse**: Toggles rendering of child files on folder click.
- [x] **F2-TC03: File Select Trigger**: Selection state css class is applied on file click.
- [x] **F2-TC04: Directory Navigation**: Navigates through nested child directories.
- [x] **F2-TC05: Create New File Action**: Spawns prompt, creates new empty VFS file, and updates tree view.
- [x] **F3-TC01: Content Loading**: Monaco Editor area loads text file content.
- [x] **F3-TC02: Edit Interaction**: Text area updates state and triggers dirty indicator.
- [x] **F3-TC03: JS Syntax Highlighting**: Applies style tokens for Javascript keywords.
- [x] **F3-TC04: CSS Syntax Highlighting**: Applies style tokens for CSS selectors.
- [x] **F3-TC05: File Save Command**: Writes edited content back to VFS on `Ctrl+S`.
- [x] **F4-TC01: Command Input display**: Captures keyboard entry in prompt text field.
- [x] **F4-TC02: Spawn Command Invocation**: Spawns process command on submit and sets status to busy.
- [x] **F4-TC03: Dynamic Output Stream**: Streams stdout chunks line-by-line.
- [x] **F4-TC04: Exit Code Completion**: Finishes process execution and logs exit code 0.
- [x] **F4-TC05: Stderr Stream Redirection**: Captures error outputs and formats in neon red.

### Tier 2: Boundary & Corner Cases
- [x] **F1-B-TC01: Extremely Narrow Viewport**: Operates smoothly down to `320px` width viewport.
- [x] **F1-B-TC02: Resizer Extremes**: Enforces min/max boundaries on drag resizers.
- [x] **F1-B-TC03: Hide All Panels**: Collapsing all panels expands Monaco Editor to take full width.
- [x] **F1-B-TC04: Dynamic System Theme Persistence**: Dark/Light system preferences do not override theme colors.
- [x] **F1-B-TC05: Fast Resize Stress Test**: Rapid drag motions do not crash or leak bounds.
- [x] **F2-B-TC01: Empty Directory Behavior**: Empty directories display "(empty directory)" placeholder.
- [x] **F2-B-TC02: Unicode Special Characters**: Accesses and opens file `cräsh_têst!#$.js` containing special characters.
- [x] **F2-B-TC03: Deeply Nested Hierarchy**: Handles indent offsets on deep folder levels (> 10 depth).
- [x] **F2-B-TC04: Large Directory Scaling**: Scale-renders large directory listings using thresholds without locking thread.
- [x] **F2-B-TC05: Missing File Selection Grace**: Catches deleted file selection gracefully with error overlay.
- [x] **F3-B-TC01: Massive Text File**: Loads and scrolls large source files efficiently.
- [x] **F3-B-TC02: Tab Switching Alert**: Warns user when switching files without saving changes.
- [x] **F3-B-TC03: Binary File Block**: Disallows editing binary formats (`.png`) and displays warning overlay.
- [x] **F3-B-TC04: Multi-Cursor Input**: Supports simultaneous multi-cursor inputs in text buffer.
- [x] **F3-B-TC05: Save Write Block**: Gracefully captures file write failures showing error banner.
- [x] **F4-B-TC01: High-Volume Output Virtualization**: Truncates logs above 500 lines to prevent DOM overflows.
- [x] **F4-B-TC02: Empty Prompt Dispatch**: Ignores submit attempts on empty prompt fields.
- [x] **F4-B-TC03: Long Prompt Wrap**: Wraps and processes long command strings cleanly.
- [x] **F4-B-TC04: Hanging Process Interruption**: Aborts execution loop on Stop/Kill request and logs code -1.
- [x] **F4-B-TC05: Arguments Escapes Injection**: Escapes special symbols to prevent command execution bypasses.

### Tier 3: Cross-Feature Combinations
- [x] **TC-X01: Explorer to Editor Loading & Highlight**: File select loads code and displays syntax highlighting.
- [x] **TC-X02: Save updates Explorer File Tree**: Saving new editor buffer lists new file node in tree.
- [x] **TC-X03: Edit File & Console Integration**: Saving file modifications feeds updated code into execution commands.
- [x] **TC-X04: Global theme variable propagation**: Accent command updates color schemes on all panels.
- [x] **TC-X05: Non-Blocking Concurrent Tasks**: Allows browsing/editing files during background streams.
- [x] **TC-X06: Auto-Clear Terminal Option**: Clears terminal panel automatically on folder selection.

### Tier 4: Real-World Scenarios
- [x] **TC-R01: Standard Code-Run Cycle**: Scaffolds, writes code, saves, runs CLI, streams, and asserts exit code.
- [x] **TC-R02: AI Refactoring Loop**: Edits file using AI stream command, refreshes editor state, and loads modifications.
- [x] **TC-R03: Conflict Resolution on Simultaneous Writes**: Pops reload confirmation when disk updates a dirty buffer, and resolves conflict.
- [x] **TC-R04: Custom Workspace Accent Mapping**: Loads configuration on startup and applies theme overrides dynamically.
