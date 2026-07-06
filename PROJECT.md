# Project: Krims Code Desktop IDE Shell

## Architecture
The Krims Code Desktop IDE is built as a Tauri 2.0 desktop shell wrapping a Vite + Vanilla JS frontend. It interfaces with the local file system and execution environment through Tauri plugins.

### Data Flow & Component Boundaries
1. **Left Panel (File Explorer)**: Queries the local file system via `@tauri-apps/plugin-fs` to list files and folders. Emits file selection events.
2. **Center Panel (Monaco Editor)**: Listens for file selection events. Reads file content via `@tauri-apps/plugin-fs`, loads it into Monaco Editor with syntax highlighting, and saves edits back to the file system.
3. **Right Panel (Krims Code Stream Console)**: Manages terminal-style text input. On submit, spawns `krims-code --prompt "<input>"` asynchronously using `@tauri-apps/plugin-shell` Command API. Streams stdout and stderr back to the console output container.
4. **Theme Configuration**: CSS custom properties enforcing the cyberpunk color scheme:
   - Base Background: `#060608`
   - Accent Color: `#00ffcc`
   - Text Color: `#ffffff`

---

## Code Layout
```
├── .agents/                    # Agent metadata (plans, progress, handoffs)
├── src-tauri/                  # Tauri 2.0 Rust backend
│   ├── capabilities/
│   │   └── default.json        # Plugin permissions (shell, fs, dialog)
│   ├── src/
│   │   └── main.rs             # Tauri main entrypoint
│   ├── tauri.conf.json         # Tauri project configuration
│   └── Cargo.toml              # Rust dependencies
├── src/                        # Frontend source code
│   ├── styles/
│   │   └── theme.css           # Cyberpunk styling and layout
│   ├── components/
│   │   ├── explorer.js         # File Explorer UI & FS interactions
│   │   ├── editor.js           # Monaco Editor integration
│   │   └── console.js          # Terminal shell process execution bridge
│   ├── index.html              # Main HTML skeleton
│   └── main.js                 # App bootstrapping and event routing
├── tests/                      # E2E Test Suite (Opaque-box)
│   └── e2e/                    # Playwright / Node-based Tauri test specs
├── package.json                # NPM configuration
├── vite.config.js              # Vite configuration
└── README.md                   # Project documentation
```

---

## Milestones

### Implementation Track
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Scaffolding & Capabilities | Setup Vite + Vanilla JS + Tauri 2.0 app and configure plugin permissions (shell, fs, dialog). | None | IN_PROGRESS |
| M2 | UI Layout & Cyberpunk Theme | Create the 3-panel UI structure and load Monaco Editor via CDN, styled in the #00ffcc and #060608 theme. | M1 | PLANNED |
| M3 | File Explorer Integration | Connect the File Explorer to Tauri's fs API, list directories, and link file selection to Monaco Editor. | M2 | PLANNED |
| M4 | Krims Code Shell Process Bridge | Implement process runner using Tauri shell command API, spawn `krims-code`, and stream stdout/stderr in real-time. | M3 | PLANNED |
| M5 | E2E Testing Integration | Run and pass E2E tests, execute verification, and perform adversarial coverage hardening (Tier 5). | M4, T1 | PLANNED |

### E2E Testing Track
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| T1 | E2E Test Suite Development | Design and implement Tier 1-4 opaque-box E2E test cases using Playwright or custom Tauri test runner. | None | IN_PROGRESS |

---

## Interface Contracts

### File Selection Event
- **Source**: `explorer.js`
- **Destination**: `editor.js` (via event router in `main.js`)
- **Event Name**: `file-selected`
- **Payload**: `{ filePath: string }`

### File Operations API (Tauri FS Wrapper)
- `readTextFile(filePath: string): Promise<string>`
- `writeTextFile(filePath: string, contents: string): Promise<void>`

### Process Execution API (Tauri Shell Wrapper)
- `spawnCommand(args: string[], onStdout: (chunk: string) => void, onStderr: (chunk: string) => void, onClose: (code: number) => void): Promise<Command>`
