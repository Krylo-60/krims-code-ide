# M1 Scaffolding and Configuration Analysis Report

## Summary
Milestone M1 establishes the structural foundation of the Aether AI Desktop IDE using Vite, Vanilla JS, and Tauri 2.0. This report outlines the exact directory layout, dependency specifications, and permissions configuration (specifically for `fs`, `shell`, and `dialog` plugins) to achieve a cross-platform cyberpunk-themed desktop shell.

---

## 1. Files to be Created or Modified

To scaffold this Tauri 2.0 application in the root directory, the following files must be created:

### Root Level Configurations

#### `package.json`
Defines the Node project metadata, build scripts, frontend dependencies, and Tauri CLI.
```json
{
  "name": "aether-ai-desktop-ide",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.0.0",
    "@tauri-apps/plugin-dialog": "^2.0.0",
    "@tauri-apps/plugin-fs": "^2.0.0",
    "@tauri-apps/plugin-shell": "^2.0.0"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.0.0",
    "vite": "^5.0.0"
  }
}
```

#### `vite.config.js`
Configures Vite's dev server and build properties to properly integrate with Tauri 2.0.
```javascript
import { defineConfig } from "vite";

export default defineConfig({
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  envPrefix: ["VITE_", "TAURI_"],
});
```

#### `index.html`
Provides the HTML skeleton containing three main containers for the panel layout and loads Monaco Editor from a CDN.
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Aether AI Desktop IDE</title>
    <link rel="stylesheet" href="/src/styles/theme.css" />
  </head>
  <body>
    <div id="app-container">
      <div id="explorer-panel" class="panel">
        <div class="panel-header">FILE EXPLORER</div>
        <div id="explorer-content" class="panel-content"></div>
      </div>
      <div id="editor-panel" class="panel">
        <div class="panel-header">MONACO EDITOR</div>
        <div id="monaco-container" class="panel-content"></div>
      </div>
      <div id="console-panel" class="panel">
        <div class="panel-header">AETHER STREAM CONSOLE</div>
        <div id="console-output" class="panel-content"></div>
        <div class="console-input-container">
          <span class="console-prompt">&gt;</span>
          <input type="text" id="console-input" placeholder="Ask Aether AI..." />
        </div>
      </div>
    </div>
    <!-- Monaco Editor Loader from CDN -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.48.0/min/vs/loader.min.js"></script>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

### Frontend Source Files (`src/`)

#### `src/main.js`
App entrypoint. Boots components and wires custom event listener paths.
```javascript
import "./styles/theme.css";

// Bootstrapping core panels
console.log("Aether AI Desktop IDE initializing...");
```

#### `src/styles/theme.css`
Cyberpunk visual identity rules as defined in the interface contract.
```css
:root {
  --bg-color: #060608;
  --accent-color: #00ffcc;
  --text-color: #ffffff;
  --panel-border: 1px solid #00ffcc;
}

body {
  margin: 0;
  padding: 0;
  background-color: var(--bg-color);
  color: var(--text-color);
  font-family: 'Courier New', Courier, monospace;
  overflow: hidden;
}

#app-container {
  display: flex;
  height: 100vh;
  width: 100vw;
}

.panel {
  display: flex;
  flex-direction: column;
  border-right: var(--panel-border);
}

#explorer-panel {
  width: 250px;
}

#editor-panel {
  flex-grow: 1;
}

#console-panel {
  width: 400px;
  border-right: none;
  border-left: var(--panel-border);
}

.panel-header {
  padding: 8px;
  background-color: rgba(0, 255, 204, 0.1);
  border-bottom: var(--panel-border);
  font-weight: bold;
  text-transform: uppercase;
  color: var(--accent-color);
  letter-spacing: 1px;
}

.panel-content {
  flex-grow: 1;
  overflow-y: auto;
  padding: 10px;
}
```

---

## 2. Tauri 2.0 Plugin Configuration

### Cargo.toml Integration
Add the Tauri plugins directly as dependencies in `src-tauri/Cargo.toml`.
```toml
[dependencies]
tauri = { version = "2.0.0" }
tauri-plugin-shell = "2.0.0"
tauri-plugin-fs = "2.0.0"
tauri-plugin-dialog = "2.0.0"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
```

### Main.rs Registration
Plugins must be registered in the builder pattern during initialization in `src-tauri/src/main.rs`.
```rust
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

### tauri.conf.json Structure
Tauri 2.0 configuration requires top-level fields for building and application window properties.
```json
{
  "productName": "aether-ai-desktop-ide",
  "version": "0.1.0",
  "identifier": "com.aether.ide",
  "build": {
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build",
    "devUrl": "http://localhost:1420",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "Aether AI Desktop IDE",
        "width": 1200,
        "height": 800,
        "resizable": true,
        "fullscreen": false,
        "label": "main"
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ]
  }
}
```

### Capabilities Configuration (`src-tauri/capabilities/default.json`)
Allows fine-grained control over API access. To support arbitrary directory browsing and the execution of the global npm CLI engine `aether-ai`, scopes must be defined.
```json
{
  "$schema": "../gen/schemas/capability.json",
  "identifier": "default",
  "description": "Default permissions for Aether AI Desktop IDE",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "dialog:default",
    {
      "identifier": "fs:allow-read-text-file",
      "allow": [{ "path": "**" }]
    },
    {
      "identifier": "fs:allow-write-text-file",
      "allow": [{ "path": "**" }]
    },
    {
      "identifier": "fs:allow-read-dir",
      "allow": [{ "path": "**" }]
    },
    {
      "identifier": "fs:allow-stat",
      "allow": [{ "path": "**" }]
    },
    {
      "identifier": "shell:allow-spawn",
      "allow": [
        {
          "name": "aether-ai",
          "cmd": "aether-ai",
          "args": ["--prompt", { "validator": ".*" }]
        },
        {
          "name": "aether-ai.cmd",
          "cmd": "aether-ai.cmd",
          "args": ["--prompt", { "validator": ".*" }]
        },
        {
          "name": "npx",
          "cmd": "npx",
          "args": ["@krishivpb60/aether-ai-cli", "--prompt", { "validator": ".*" }]
        },
        {
          "name": "npx.cmd",
          "cmd": "npx.cmd",
          "args": ["@krishivpb60/aether-ai-cli", "--prompt", { "validator": ".*" }]
        }
      ]
    }
  ]
}
```

---

## 3. Directory Layout and Key Dependencies

### Exact Proposed Directory Structure
```
aether-ai-cli-ide/
├── PROJECT.md
├── package.json
├── vite.config.js
├── index.html
├── src/
│   ├── main.js
│   ├── styles/
│   │   └── theme.css
│   └── components/
│       ├── explorer.js
│       ├── editor.js
│       └── console.js
├── src-tauri/
│   ├── Cargo.toml
│   ├── build.rs
│   ├── tauri.conf.json
│   ├── src/
│   │   └── main.rs
│   └── capabilities/
│       └── default.json
└── tests/
    └── e2e/
```

### Dependencies Breakdown

#### Frontend (`package.json`)
- **Production Dependencies**:
  - `@tauri-apps/api: ^2.0.0` — Core JS APIs
  - `@tauri-apps/plugin-shell: ^2.0.0` — Command Execution
  - `@tauri-apps/plugin-fs: ^2.0.0` — File Access
  - `@tauri-apps/plugin-dialog: ^2.0.0` — Open/Save Dialog boxes
- **Development Dependencies**:
  - `@tauri-apps/cli: ^2.0.0` — Command Line interface to compile Rust
  - `vite: ^5.0.0` — Bundle and Hot Module Replacement dev server

#### Backend (`Cargo.toml`)
- **Rust dependencies**:
  - `tauri = { version = "2.0.0" }`
  - `tauri-plugin-shell = "2.0.0"`
  - `tauri-plugin-fs = "2.0.0"`
  - `tauri-plugin-dialog = "2.0.0"`
  - `serde = { version = "1.0", features = ["derive"] }`
  - `serde_json = "1.0"`
- **Build dependencies**:
  - `tauri-build = { version = "2.0.0" }`

---

# Handoff Report — M1 Scaffolding Investigation

## Observation
- Currently, the workspace folder `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide` contains only `PROJECT.md` and `.agents/`.
- No application code, package.json, or Cargo.toml exists.
- The project requirement mandates Tauri 2.0, Vite, and Vanilla JS, utilizing three specific plugins (`shell`, `fs`, `dialog`).

## Logic Chain
- Tauri 2.0 shifted permissions management from `tauri.conf.json` into isolated capabilities files (e.g. `capabilities/default.json`). Therefore, permissions like `fs:allow-read-text-file` and `shell:allow-spawn` must be declared inside `capabilities/default.json`.
- The shell plugin needs specific scope permissions to spawn `aether-ai`. Since global npm packages execute via platform-dependent wrapper binaries, permissions must allow spawning `aether-ai` (Unix), `aether-ai.cmd` (Windows), and the generic fallback `npx`/`npx.cmd` calling the specific package.
- The project specifications request a cyberpunk theme (#00ffcc and #060608) and three-panel structure. Layout coordinates are specified inside the CSS file `src/styles/theme.css` and loaded through `index.html`.

## Caveats
- Since the environment is Windows, the shell plugin execution will fail if `aether-ai` is run without specifying `.cmd` suffix or wrapper. The provided capabilities file accounts for both configurations.
- The Monaco Editor is loaded from a CDN. Off-line execution won't load the editor; if offline support is required later, Monaco npm assets would need local bundling.

## Conclusion
- The workspace must be scaffolded with the outlined configurations.
- The next step is for the implementation worker to write the package.json, Cargo.toml, configurations, and index skeleton files.

## Verification Method
1. The implementation worker must create files as detailed in the report.
2. Run `npm install` inside the project root to install Node dependencies.
3. Run `npm run tauri dev` or `cargo build` in the backend to compile the Rust binary.
4. Verify the application window launches successfully and the CLI developer tools report no console errors regarding unresolved plugins.
