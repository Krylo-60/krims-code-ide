# Handoff Report — E2E Test Suite Design

## 1. Observation
We examined the project architecture and files in the repository:
- `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\PROJECT.md`
  - In lines 3-14: "The Aether AI Desktop IDE is built as a Tauri 2.0 desktop shell wrapping a Vite + Vanilla JS frontend." Component boundaries outline the 3-panel UI layout: "Left Panel (File Explorer)", "Center Panel (Monaco Editor)", and "Right Panel (Aether Stream Console)".
  - In lines 63-77: Interface contracts define a `file-selected` event emitting `{ filePath: string }` payload, `@tauri-apps/plugin-fs` file operations, and `@tauri-apps/plugin-shell` command spawning using a `spawnCommand` wrapper that invokes `aether-ai --prompt "<input>"`.
- The repository was checked using `find_by_name` and only `PROJECT.md` exists outside of `.agents/`. No test directories or frontend code are currently scaffolded.

---

## 2. Logic Chain
- **Testing Approach**: E2E testing of Tauri desktop apps is traditionally done via WebDriver/Appium or WebKit/Chromium testing. In our case, the frontend runs standard HTML5 / ES modules that invoke Tauri's IPC channels (`window.__TAURI_IPC__`) to perform FS and process operations.
- **IPC Mocking**: Intercepting Tauri's IPC commands within a standard browser (using Playwright's `page.addInitScript`) allows us to run Vite's frontend assets directly in Playwright, mocking out OS-specific Tauri dependencies. This achieves highly performant, opaque-box E2E testing without running the native Rust build container.
- **Tauri 2.0 Channel Architecture**: In Tauri 2.0, streaming APIs (such as the shell command spawn stdout/stderr streams) use the Tauri Channel concept. By intercepting `plugin:shell|spawn` calls and using `window.__TAURI_INTERNALS__.channels[channelId](eventData)`, we can feed byte-encoded `Stdout`/`Stderr` events back to the console to verify streaming behavior.
- **Coverage Validation**: To satisfy user requirements, we must design a test suite covering 4 features with 5 coverage tests and 5 boundary tests each, plus pairwise integration and real-world scenarios, totaling 51 tests (exceeding the required 49).

---

## 3. Caveats
- Since the frontend code is not yet written, our test selectors assume reasonable elements will exist (e.g., `#left-panel-explorer`, `#center-panel-editor`, `#console-input-field`, `#console-output-container`). The implementer must align the frontend DOM elements with these selectors, or adjust the selectors in the spec.
- Binary file viewing in Monaco (such as images/PDFs) is assumed to show a fallback message; we mocked this scenario but did not test actual binary file decoders.
- The tests assume that Vite's dev server runs on `http://localhost:5173`. If the port changes, the Playwright config `baseURL` must be adjusted.

---

## 4. Conclusion
We proposed a complete E2E testing architecture layout and configuration, implemented the mock Tauri IPC layer (`proposed_tauri-mock.js`), and documented 51 E2E tests across 4 tiers.

### Proposed Test Infrastructure Layout
```
tests/
├── e2e/
│   ├── helpers/
│   │   └── tauri-mock.js      # Tauri 2.0 IPC/Shell mocking layer
│   ├── specs/
│   │   ├── theme.spec.js      # Tier 1 & 2 UI Layout & Theme tests
│   │   ├── explorer.spec.js   # Tier 1 & 2 File Explorer tests
│   │   ├── editor.spec.js     # Tier 1 & 2 Monaco Editor tests
│   │   ├── console.spec.js    # Tier 1 & 2 Aether Stream Console tests
│   │   ├── integration.spec.js # Tier 3 Cross-Feature Combination tests
│   │   └── scenarios.spec.js  # Tier 4 Real-World Application Scenarios
│   └── playwright.config.js   # Playwright configuration
```

### Complete Test Case Checklist (51 Tests)

#### Tier 1: Feature Coverage (20 Tests)
* **UI Layout & Cyberpunk Theme**
  1. `T1.UI.1`: 3-panel split layout structure (Explorer left, Editor center, Console right) is visible.
  2. `T1.UI.2`: Base background color complies with `#060608` theme value.
  3. `T1.UI.3`: High-contrast accent borders and highlights comply with neon teal `#00ffcc`.
  4. `T1.UI.4`: Default text elements render in white `#ffffff` color.
  5. `T1.UI.5`: Resizing window scales grid cells proportionally without layout breakages.
* **File Explorer (Left Panel)**
  6. `T1.EXP.1`: Reads mock filesystem root path and renders tree structure list.
  7. `T1.EXP.2`: Clicking a folder item expands it to show child directories and files.
  8. `T1.EXP.3`: Clicking a folder item again collapses the tree node.
  9. `T1.EXP.4`: Clicking a file highlights it and applies selected class styling.
  10. `T1.EXP.5`: File click fires the `file-selected` event with the correct file path payload.
* **Monaco Editor (Center Panel)**
  11. `T1.ED.1`: Monaco Editor container is successfully initialized.
  12. `T1.ED.2`: Selecting a file from the explorer loads its exact text contents into Monaco.
  13. `T1.ED.3`: Monaco applies syntax highlighting based on file extension (JSON, CSS, JS).
  14. `T1.ED.4`: Typing in Monaco changes the editor text buffer.
  15. `T1.ED.5`: Saving (`Ctrl+S`) triggers Tauri FS `writeTextFile` to update the filesystem.
* **Aether Stream Console (Right Panel)**
  16. `T1.CON.1`: Submit button is enabled and inputs can be submitted via Enter or click.
  17. `T1.CON.2`: Output streams stdout chunks from `aether-ai` command in real-time.
  18. `T1.CON.3`: Stderr chunks render styled in warning/error neon red.
  19. `T1.CON.4`: Process lifecycle closes successfully and terminal enters idle state.
  20. `T1.CON.5`: Stop button successfully kills running `aether-ai` stream.

#### Tier 2: Boundary & Corner Cases (20 Tests)
* **UI Layout & Cyberpunk Theme**
  21. `T2.UI.1`: Extreme viewport widths (400px to 2560px) don't break panel flex layouts.
  22. `T2.UI.2`: Collapsing left/right panels allows center editor to dynamically take full width.
  23. `T2.UI.3`: Minimum text color contrast against deep black background satisfies standard AA requirements.
  24. `T2.UI.4`: Empty state layouts are themed appropriately when no workspace folder is loaded.
  25. `T2.UI.5`: Custom monospace font fallback handles system font missing issues gracefully.
* **File Explorer (Left Panel)**
  26. `T2.EXP.1`: Opening an empty folder lists an empty state signifier.
  27. `T2.EXP.2`: Deeply nested folders (>=10 levels) are rendered without tree-line alignment drift.
  28. `T2.EXP.3`: File names containing spaces and special emojis (`test-🎉.json`) select and load correctly.
  29. `T2.EXP.4`: Directories with 100+ files load without blocking the UI main thread.
  30. `T2.EXP.5`: Handles filesystem read permission errors by showing a clean error toast.
* **Monaco Editor (Center Panel)**
  31. `T2.ED.1`: Opening non-text or binary files (e.g. PNGs) blocks editing and shows a fallback error message.
  32. `T2.ED.2`: Loading very large files (e.g., 2MB+) loads with virtual scrolling without locking the page.
  33. `T2.ED.3`: Navigating away from a file with unsaved changes shows a discard confirmation warning.
  34. `T2.ED.4`: Handles concurrent external file writes on save by showing a merge conflict dialog.
  35. `T2.ED.5`: Saving an empty file (0 bytes) writes correctly without failing or leaving garbage text.
* **Aether Stream Console (Right Panel)**
  36. `T2.CON.1`: Empty or whitespace-only console inputs are blocked by frontend validation.
  37. `T2.CON.2`: Spawning failure (e.g. binary missing) prints command-not-found to console output.
  38. `T2.CON.3`: Extremely long prompt inputs (e.g., 5000+ chars) are parsed without truncation.
  39. `T2.CON.4`: Submitting a command while another is executing is disabled (or queued).
  40. `T2.CON.5`: Execution returning a non-zero exit code outputs a critical red failure message.

#### Tier 3: Cross-Feature Combinations (6 Tests)
  41. `T3.1`: **Explorer & Editor**: Open file -> edit -> save -> open second file -> return to first -> verify edits persist.
  42. `T3.2`: **Editor & Console**: Save config file inside Monaco -> execute prompt in Console -> console process reflects updated config values.
  43. `T3.3`: **Explorer & Console**: Select path in Explorer -> prompt console -> shell process executes inside that selected folder context.
  44. `T3.4`: **Theme & Editor**: Toggle global application theme -> Monaco editor skin changes dynamically between dark/high-contrast.
  45. `T3.5`: **Theme & Console**: Toggle global application theme -> console stream text colors update instantly without breaking active command execution.
  46. `T3.6`: **Explorer, Editor & Console**: Select shell script -> modify lines in editor -> save -> run Console cmd -> verify new script edits are run.

#### Tier 4: Real-World Application Scenarios (5 Tests)
  47. `T4.1`: **Standard Feature Development Cycle**: Browse files in left explorer -> select `main.js` -> load to editor -> make changes -> click save -> prompt console to explain changes -> watch AI stream print explanation of edit.
  48. `T4.2`: **AI-Driven Refactoring**: Edit file -> prompt console "refactor stylesheet" -> console triggers execution -> code is generated -> editor content is refreshed dynamically from disk -> user reviews modifications.
  49. `T4.3`: **Compile Error Fix Scenario**: Run compile command in console -> compiler outputs standard error format containing file/line -> console parses error, renders it as link -> user clicks link -> editor loads exact file and scrolls to error line -> user edits line -> re-runs compiler -> success.
  50. `T4.4`: **New Project Scaffolding**: Create a new folder -> observe empty explorer -> run `init` template command in console -> watch console stream file creation logs -> explorer automatically populates with template files (`index.html`, `package.json`).
  51. `T4.5`: **Workspace Global Search**: Type search command -> console streams list of occurrences with file links -> user clicks a link -> editor highlights match -> user repeats process to cycle through matches.

---

## 5. Verification Method
1. Inspect the proposed configuration files:
   - `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\explorer_t1_1\proposed_playwright.config.js`
   - `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\explorer_t1_1\proposed_tauri-mock.js`
   - `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\explorer_t1_1\proposed_example.spec.js`
2. When the frontend is scaffolded, these proposed files should be copied to:
   - Config: `/playwright.config.js`
   - Mock layer: `/tests/e2e/helpers/tauri-mock.js`
   - Test files: `/tests/e2e/specs/...`
3. Execute the Playwright E2E suite via:
   ```bash
   npx playwright test
   ```
4. Verification succeeds if all tests pass using the mocked Tauri filesystem and command execution.
