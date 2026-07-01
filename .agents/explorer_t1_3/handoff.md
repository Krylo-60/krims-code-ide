# Handoff: E2E Test Suite Design for Aether AI Desktop IDE

## 1. Observation
- The project architecture is defined in `PROJECT.md` at the project root and `.agents/sub_orch_implementation/SCOPE.md`.
- The IDE consists of a 3-panel UI: Left Panel (File Explorer), Center Panel (Monaco Editor), and Right Panel (Aether Stream Console).
- Interface contracts specify:
  - File Selection Event: `file-selected` event with payload `{ filePath: string }`.
  - File Operations API: wrapper for `@tauri-apps/plugin-fs` using `readTextFile` and `writeTextFile`.
  - Process Execution API: wrapper for `@tauri-apps/plugin-shell` using `spawnCommand`.
- The cyberpunk theme uses custom CSS properties: `--bg-color: #060608`, `--accent-color: #00ffcc`, `--text-color: #ffffff`.
- Currently, the codebase is in the scaffolding phase (M1), and E2E tests are planned as opaque-box tests (T1) using Playwright.

---

## 2. Logic Chain
- E2E tests run on a webview or browser environment. Under native Tauri, frontend code calls `window.__TAURI_IPC__` or `window.ipc.postMessage` to communicate with the Rust backend.
- To execute E2E tests in a regular browser (like Chromium) without compiling Rust and spawning the native OS window, we can intercept and mock the Tauri 2.0 IPC interface via Playwright's `page.addInitScript()`.
- Mocking the IPC layer allows us to provide a fully in-memory virtual filesystem and process spawner for `aether-ai`. This lets the tests assert panel interactions, file loading/saving, and terminal streaming independently and reliably.
- Designing 50 tests across 4 Tiers covers all critical functionality, boundary limits, cross-feature transitions, and real-world user flows to guarantee 100% feature coverage and regression safety.

---

## 3. Caveats
- The application code is not yet scaffolded; hence, tests are designed based on API contracts in `PROJECT.md`. Adjustments to selectors might be needed during actual implementation.
- Mocks assume standard Tauri 2.0 command syntax (`plugin:fs|read_text_file`, `plugin:fs|write_text_file`, `plugin:fs|read_dir`, `plugin:shell|spawn`).
- OS-level native dialog boxes and hardware interactions are mocked at the IPC boundary.

---

## 4. Conclusion
A robust Playwright-based E2E testing framework has been designed, detailing the directory layout, configuration file, mock implementation, and a comprehensive 50-test-case checklist.

---

## 5. Proposed Test Infrastructure Layout
```
tests/
├── e2e/
│   ├── helpers/
│   │   └── tauri-mock.js      # Tauri 2.0 IPC & event system mock injection
│   ├── specs/
│   │   ├── layout.spec.js     # UI Layout & Cyberpunk Theme specs (T1/T2)
│   │   ├── explorer.spec.js   # File Explorer specs (T1/T2)
│   │   ├── editor.spec.js     # Monaco Editor specs (T1/T2)
│   │   ├── console.spec.js    # Aether Stream Console specs (T1/T2)
│   │   ├── composite.spec.js  # Cross-Feature Combination specs (T3)
│   │   └── scenarios.spec.js  # Real-World Scenario specs (T4)
│   └── playwright.config.js   # Playwright E2E configuration
```

### Playwright Configuration (`tests/e2e/playwright.config.js`)
```javascript
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './specs',
  timeout: 30000,
  expect: {
    timeout: 5000
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'http://localhost:5173', // Vite development server port
    trace: 'on-first-retry',
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    }
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
```

### Tauri IPC Mock Script (`tests/e2e/helpers/tauri-mock.js`)
```javascript
export async function setupTauriMocks(page) {
  await page.addInitScript(() => {
    // 1. In-Memory Virtual File System state
    const mockFilesystem = {
      '/projects/demo/src/main.js': 'console.log("Hello, Aether AI!");',
      '/projects/demo/package.json': '{\n  "name": "aether-demo",\n  "version": "1.0.0"\n}',
      '/projects/demo/README.md': '# Cyberpunk IDE\nLoaded successfully.',
      '/projects/demo/src/styles.css': ':root {\n  --accent: #00ffcc;\n}',
      '/projects/demo/src/components/explorer.js': '// File explorer component'
    };

    const directoryTree = {
      '/': [
        { name: 'projects', isDirectory: true, isFile: false }
      ],
      '/projects': [
        { name: 'demo', isDirectory: true, isFile: false }
      ],
      '/projects/demo': [
        { name: 'src', isDirectory: true, isFile: false },
        { name: 'package.json', isDirectory: false, isFile: true },
        { name: 'README.md', isDirectory: false, isFile: true }
      ],
      '/projects/demo/src': [
        { name: 'main.js', isDirectory: false, isFile: true },
        { name: 'styles.css', isDirectory: false, isFile: true },
        { name: 'components', isDirectory: true, isFile: false }
      ],
      '/projects/demo/src/components': [
        { name: 'explorer.js', isDirectory: false, isFile: true }
      ]
    };

    // 2. Tauri Event System mock
    const eventListeners = {};
    const mockListen = (eventName, callback) => {
      if (!eventListeners[eventName]) {
        eventListeners[eventName] = [];
      }
      const id = Math.random().toString(36).substring(7);
      eventListeners[eventName].push({ id, callback });
      return () => {
        eventListeners[eventName] = eventListeners[eventName].filter(l => l.id !== id);
      };
    };

    const mockEmit = (eventName, payload) => {
      if (eventListeners[eventName]) {
        eventListeners[eventName].forEach(l => l.callback({ payload }));
      }
    };

    // 3. Define Tauri globals
    window.__TAURI_INTERNALS__ = {
      transformCallback: (callback) => callback,
      invoke: async (cmd, args = {}) => handleIpc(cmd, args)
    };

    window.__TAURI_IPC__ = async (message) => {
      const { cmd, callback, error, ...args } = message;
      try {
        const result = await handleIpc(cmd, args);
        if (typeof callback === 'function') callback(result);
        else if (typeof callback === 'number' || typeof callback === 'string') {
          if (window[callback]) window[callback](result);
        }
      } catch (err) {
        if (typeof error === 'function') error(err.message || err);
        else if (typeof error === 'number' || typeof error === 'string') {
          if (window[error]) window[error](err.message || err);
        }
      }
    };

    window.ipc = {
      postMessage: (message) => {
        const parsed = typeof message === 'string' ? JSON.parse(message) : message;
        window.__TAURI_IPC__(parsed);
      }
    };

    // 4. IPC Router logic
    async function handleIpc(cmd, args) {
      console.log(`[Tauri IPC Mock] cmd: ${cmd}`, args);

      // File System Plugin mocking
      if (cmd === 'plugin:fs|read_text_file' || cmd === 'plugin:fs|read_file') {
        const path = args.path;
        if (mockFilesystem[path] !== undefined) {
          return mockFilesystem[path];
        }
        throw new Error(`File not found: ${path}`);
      }

      if (cmd === 'plugin:fs|write_text_file' || cmd === 'plugin:fs|write_file') {
        const { path, contents } = args;
        let textContent = contents;
        if (Array.isArray(contents)) {
          textContent = String.fromCharCode(...contents);
        } else if (contents instanceof Uint8Array) {
          textContent = new TextDecoder().decode(contents);
        }
        mockFilesystem[path] = textContent;

        // Automatically update the directory structure for new files
        const lastSlash = path.lastIndexOf('/');
        const dirPath = lastSlash === -1 ? '/' : path.substring(0, lastSlash);
        const fileName = path.substring(lastSlash + 1);
        const entries = directoryTree[dirPath] || [];
        if (!entries.some(e => e.name === fileName)) {
          entries.push({ name: fileName, isDirectory: false, isFile: true });
          directoryTree[dirPath] = entries;
        }
        return;
      }

      if (cmd === 'plugin:fs|read_dir' || cmd === 'plugin:fs|read_directory') {
        const path = args.path;
        if (directoryTree[path] !== undefined) {
          return directoryTree[path];
        }
        throw new Error(`Directory not found: ${path}`);
      }

      if (cmd === 'plugin:fs|exists') {
        const path = args.path;
        return mockFilesystem[path] !== undefined || directoryTree[path] !== undefined;
      }

      // Shell Plugin mocking
      if (cmd === 'plugin:shell|spawn' || cmd === 'plugin:shell|execute') {
        const { program, args: cmdArgs } = args;
        if (program.includes('aether-ai')) {
          const commandId = Math.floor(Math.random() * 100000);
          let promptVal = '';
          const promptIdx = cmdArgs.indexOf('--prompt');
          if (promptIdx !== -1 && promptIdx + 1 < cmdArgs.length) {
            promptVal = cmdArgs[promptIdx + 1];
          }

          // Simulate streaming command execution
          setTimeout(() => {
            const stdoutEv = `plugin:shell|stdout|${commandId}`;
            const stderrEv = `plugin:shell|stderr|${commandId}`;
            const closeEv = `plugin:shell|close|${commandId}`;

            if (promptVal.toLowerCase().includes('error')) {
              mockEmit(stderrEv, `Error: Failed to process prompt "${promptVal}"\n`);
              mockEmit(closeEv, { code: 1, signal: null });
            } else {
              mockEmit(stdoutEv, `[AETHER-AI] Processing prompt...\n`);
              setTimeout(() => {
                mockEmit(stdoutEv, `[AETHER-AI] Response for "${promptVal}": Custom cyberpunk configuration loaded.\n`);
                mockEmit(closeEv, { code: 0, signal: null });
              }, 100);
            }
          }, 50);

          return { pid: commandId };
        }
        throw new Error(`Unknown shell program: ${program}`);
      }

      // Event listener registration
      if (cmd === 'plugin:event|listen') {
        const { event, handler } = args;
        return mockListen(event, handler);
      }

      // Dialog fallback mocking
      if (cmd.startsWith('plugin:dialog')) {
        return '/projects/demo/src/main.js';
      }

      console.warn(`[Tauri IPC Mock] Unhandled command invocation: ${cmd}`);
      return null;
    }

    // Expose mock backdoor hook for assertions or system state manipulation
    window.__E2E_FS_MOCK__ = {
      files: mockFilesystem,
      directories: directoryTree,
      setFile: (path, content) => { mockFilesystem[path] = content; },
      getFile: (path) => mockFilesystem[path],
      emitEvent: (name, payload) => mockEmit(name, payload)
    };
  });
}
```

---

## 6. E2E Test Cases Checklist (50 Tests)

### Tier 1: Feature Coverage (20 Tests)
#### Feature 1: UI Layout & Cyberpunk Theme
- [ ] **F1-TC01: Initial Layout Visibility**: Assert that Left Panel (Explorer), Center Panel (Monaco Editor), and Right Panel (Console) are visible on initial app loading.
- [ ] **F1-TC02: Theme Custom Properties**: Validate that elements match variables: background (`#060608`), accent (`#00ffcc`), and text (`#ffffff`).
- [ ] **F1-TC03: Left Resizer Handle Drag**: Drag resizer handle between Left Panel and Center Panel, asserting layout width changes.
- [ ] **F1-TC04: Toggle Panel Visibility Buttons**: Click collapse buttons for the Left and Right panels and verify they toggle display state.
- [ ] **F1-TC05: Monospace Font Selection**: Verify Monaco Editor and terminal output container use monospace typography stack.

#### Feature 2: File Explorer (Left Panel)
- [ ] **F2-TC01: Render Root Directories**: Verify list of directories/files inside root (`/projects`) is rendered on launch.
- [ ] **F2-TC02: Node Expansion/Collapse**: Expand a folder node to reveal files, click it again to collapse and hide files.
- [ ] **F2-TC03: File Select Trigger**: Click a file node and assert that a selection state class is applied.
- [ ] **F2-TC04: Directory Navigation**: Double-click deeper sub-directories and ensure the sub-paths expand correctly.
- [ ] **F2-TC05: Create New File Action**: Trigger "New File" dialog/prompt, input name, and assert file tree updates.

#### Feature 3: Monaco Editor (Center Panel)
- [ ] **F3-TC01: Content Loading**: Select a file (e.g. `main.js`) and assert that Monaco loads its correct text content.
- [ ] **F3-TC02: Edit Interaction**: Simulate typing into Monaco Editor container and verify inner model value changes.
- [ ] **F3-TC03: JS Syntax Highlighting**: Load a `.js` file, verify editor applies Javascript tokens/css classes.
- [ ] **F3-TC04: CSS Syntax Highlighting**: Load a `.css` file, verify CSS token/css classes are loaded.
- [ ] **F3-TC05: File Save Command**: Modify content, hit Ctrl+S, and assert that mock FS write is invoked with modified contents.

#### Feature 4: Aether Stream Console (Right Panel)
- [ ] **F4-TC01: Command Input display**: Type a prompt command into the input element and verify value matches.
- [ ] **F4-TC02: Spawn Command Invocation**: Hit Enter key and verify `aether-ai` command is executed with `--prompt` argument.
- [ ] **F4-TC03: Dynamic Output Stream**: Verify console container appends text chunks dynamically as they are received.
- [ ] **F4-TC04: Exit Code Completion**: Verify execution finishes by printing correct exit code (`[Exit Code: 0]`).
- [ ] **F4-TC05: Stderr Stream Redirection**: Run command with 'error' keyword, verify output prints to console in red error font.

---

### Tier 2: Boundary & Corner Cases (20 Tests)
#### Feature 1: UI Layout Boundaries
- [ ] **F1-B-TC01: Extremely Narrow Viewport**: Load application in a `320px` width viewport and verify layout doesn't break.
- [ ] **F1-B-TC02: Resizer Extremes**: Attempt to drag resizer to 0px or 100% and verify layout enforces min/max panel widths.
- [ ] **F1-B-TC03: Hide All Panels**: Collapse Left and Right panels simultaneously; verify Monaco Editor expands to full width.
- [ ] **F1-B-TC04: Dynamic System Theme Persistence**: Alter OS dark/light setting and verify the CSS custom properties remain locked to Cyberpunk colors.
- [ ] **F1-B-TC05: Fast Resize Stress Test**: Resize panels rapidly back-and-forth; verify UI doesn't crash or leak layout bounds.

#### Feature 2: File Explorer Boundaries
- [ ] **F2-B-TC01: Empty Directory Behavior**: Expand an empty directory; verify a placeholder state (e.g., "Empty Directory") is visible.
- [ ] **F2-B-TC02: Unicode Special Characters**: Access file named `cräsh_têst!#$.js`; verify it loads and displays in Monaco.
- [ ] **F2-B-TC03: Deeply Nested Hierarchy**: Access file at path depth > 10; verify panel displays node and tree indentation wraps gracefully.
- [ ] **F2-B-TC04: Large Directory Scaling**: Mock folder with 1000+ files and verify folder expands quickly without locking the browser.
- [ ] **F2-B-TC05: Missing File Selection Grace**: Select file that has been deleted; verify application shows an error dialog without crashing.

#### Feature 3: Monaco Editor Boundaries
- [ ] **F3-B-TC01: Massive Text File**: Load 10MB file; verify editor handles it (or prompts truncation warning) without memory crash.
- [ ] **F3-B-TC02: Tab Switching Alert**: Edit file, click a different file in tree, verify alert prompt ("Discard changes?") appears.
- [ ] **F3-B-TC03: Binary File Block**: Click binary file (e.g., `.png`); verify editor renders binary disclaimer warning instead of garbage text.
- [ ] **F3-B-TC04: Multi-Cursor Input**: Insert 10 parallel cursors; verify editing propagates text edits without lag.
- [ ] **F3-B-TC05: Save Write Block**: Mock file write failure (disk full/permission denied); verify error notification banner appears.

#### Feature 4: Aether Stream Console Boundaries
- [ ] **F4-B-TC01: High-Volume Output Virtualization**: Stream 50,000 output lines; verify container truncates or virtualizes rows to save memory.
- [ ] **F4-B-TC02: Empty Prompt Dispatch**: Submit empty command input and verify shell command is not triggered.
- [ ] **F4-B-TC03: Long Prompt Wrap**: Input 10,000 character prompt string and verify text-area wraps and spawns command correctly.
- [ ] **F4-B-TC04: Hanging Process Interruption**: Launch long-running process, click "Stop/Kill" button, verify mock process is halted and close event displays.
- [ ] **F4-B-TC05: Arguments Escapes Injection**: Input prompt with shell symbols (e.g. `&&`, `|`, `"`), verify arguments are safely escaped on invocation.

---

### Tier 3: Cross-Feature Combinations (6 Tests)
- [ ] **TC-X01: Explorer to Editor Loading & Highlight**: Click a `.css` file in Explorer, verify it loads into Monaco, and assert stylesheet highlighting is applied.
- [ ] **TC-X02: Save updates Explorer File Tree**: Create and save a new file in Editor; assert that Left Explorer updates to list the new file node dynamically.
- [ ] **TC-X03: Edit File & Console Integration**: Edit and save a mock file in Monaco; trigger a shell command that references that file, verifying the shell receives the updated content.
- [ ] **TC-X04: Global theme variable propagation**: Toggle global theme accent color; verify color shifts instantly on Explorer folder icons, Editor selection, and Console text caret.
- [ ] **TC-X05: Non-Blocking Concurrent Tasks**: Spawn a streaming console prompt and, while active, browse files in Left Panel and load another file in Editor. Verify both panels operate smoothly without freeze.
- [ ] **TC-X06: Auto-Clear Terminal Option**: Check the "Clear terminal on load" box, select a file from explorer, and verify Console text clears.

---

### Tier 4: Real-World Application Scenarios (4 Scenarios)
- [ ] **TC-R01: Standard Code-Run Cycle**:
  1. Click "New File" icon on Left Panel, name it `script.js`.
  2. Write code into Monaco Editor: `console.log("Aether AI execution");` and hit Ctrl+S.
  3. Enter command: `aether-ai --prompt "run script.js"` in Right Console.
  4. Assert stderr is empty, stdout streams mock execution log, and exits with 0.
- [ ] **TC-R02: AI Refactoring Loop**:
  1. Select `explorer.js` in Left Panel.
  2. Input prompt in Console: `aether-ai --prompt "add icons to explorer.js"`.
  3. Verify output streams file edits, and writes updated code back to mock filesystem.
  4. Assert Editor prompts "Reload file", updates view, and displays correct icon addition.
- [ ] **TC-R03: Conflict Resolution on Simultaneous Writes**:
  1. Modify `package.json` in Editor without saving.
  2. Run command `aether-ai --prompt "npm install"` in Console.
  3. The mock process completes execution and updates `package.json` on disk.
  4. Assert Editor opens dialog: "File changed on disk. Overwrite local edits or reload?".
  5. Select "Reload", verify Monaco refreshes with installation dependencies.
- [ ] **TC-R04: Custom Workspace Accent Mapping**:
  1. Expand and open project directory containing custom `.aether-config.json` defining accent color `#ff0055`.
  2. Assert that layout panels and Console change their borders and highlights dynamically.
  3. Submit a prompt, verify that the console logs print in the `#ff0055` accent color.

---

## 7. Verification Method
1. Inspect the handoff report at `.agents/explorer_t1_3/handoff.md`.
2. Playwright execution can be verified by installing dependencies and running:
   ```bash
   npm i -D @playwright/test
   npx playwright test
   ```
3. Test layout and config can be loaded and syntactically validated in NodeJS without application files.
