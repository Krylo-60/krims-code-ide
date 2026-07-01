# Analysis Report: Milestone M1 — Project Scaffolding & Configuration

## 1. Summary of Findings
Milestone M1 establishes the foundation of the Aether AI Desktop IDE. Setting up a Vite + Vanilla JS + Tauri 2.0 desktop shell wrapping requires a clear separation of frontend files (Node/Vite) and backend files (Rust/Cargo), along with explicit plugin registrations. 

In Tauri 2.0, core APIs like **filesystem**, **command shell execution**, and **native dialogs** are decoupled into external plugins. They must be registered in Rust (`Cargo.toml` and `main.rs`), installed in NPM (`package.json`), and explicitly authorized via Tauri 2.0's capabilities security model (`capabilities/default.json`).

---

## 2. Recommended Directory Structure
The following layout should be created in the empty workspace root directory `C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide`:

```text
├── .agents/                    # Agent metadata (plans, progress, handoffs)
├── src-tauri/                  # Tauri 2.0 Rust backend
│   ├── capabilities/
│   │   └── default.json        # Plugin permissions (shell, fs, dialog)
│   ├── src/
│   │   └── main.rs             # Tauri main entrypoint & plugin initialization
│   ├── tauri.conf.json         # Tauri 2.0 project configuration
│   ├── build.rs                # Rust build script
│   └── Cargo.toml              # Rust crate metadata and backend dependencies
├── src/                        # Frontend source code
│   ├── styles/
│   │   └── theme.css           # Cyberpunk styling and UI layout
│   ├── components/
│   │   ├── explorer.js         # File Explorer UI & FS interactions
│   │   ├── editor.js           # Monaco Editor integration
│   │   └── console.js          # Terminal shell process execution bridge
│   ├── index.html              # Main HTML skeleton
│   └── main.js                 # App bootstrapping and event routing
├── package.json                # NPM packages, scripts, & frontend dependencies
├── vite.config.js              # Vite configuration (server ports and dev settings)
├── .gitignore                  # Git ignore files for Node, Vite, Rust
└── README.md                   # Project documentation
```

---

## 3. Frontend Scaffolding & Dependencies

### package.json
The frontend project metadata and dependencies. We use Tauri 2.0 packages (`@tauri-apps/api` and `@tauri-apps/plugin-*`) and Vite.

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

### vite.config.js
Vite must be configured to run on a stable, fixed port and not obscure Rust build error messages.

```javascript
import { defineConfig } from "vite";

export default defineConfig({
  // Prevent Vite from obscuring Rust errors
  clearScreen: false,
  // Tauri expects a fixed port, fail if that port is already in use
  server: {
    strictPort: true,
    port: 5173,
    host: true // Listen on all local IPs
  }
});
```

### index.html
Simple HTML wrapper linking the entry script `src/main.js`.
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
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

---

## 4. Backend Scaffolding & Dependencies (Rust)

### src-tauri/Cargo.toml
Cargo dependency settings. Includes the core `tauri` package and the required Tauri 2.0 Rust plugins.

```toml
[package]
name = "aether-ai-desktop-ide"
version = "0.1.0"
description = "Aether AI Desktop IDE Shell"
authors = ["Krishiv PB"]
edition = "2021"

[build-dependencies]
tauri-build = { version = "2.0", features = [] }

[dependencies]
tauri = { version = "2.0", features = [] }
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
tauri-plugin-shell = "2.0"
tauri-plugin-fs = "2.0"
tauri-plugin-dialog = "2.0"
```

### src-tauri/build.rs
Standard Tauri build script required to bundle assets.
```rust
fn main() {
    tauri_build::build()
}
```

### src-tauri/src/main.rs
Main entry point where plugins are registered with the Tauri builder.
```rust
// Prevents additional console window on Windows in release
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

---

## 5. Tauri 2.0 Config & Capabilities Security

### src-tauri/tauri.conf.json
Build commands configure frontend dev assets mapping.
```json
{
  "productName": "Aether AI Desktop IDE",
  "version": "0.1.0",
  "identifier": "com.aether.ai.desktop.ide",
  "build": {
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist",
    "devUrl": "http://localhost:5173"
  },
  "app": {
    "windows": [
      {
        "title": "Aether AI Desktop IDE",
        "width": 1280,
        "height": 720,
        "resizable": true,
        "fullscreen": false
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

### src-tauri/capabilities/default.json
Tauri 2.0 uses capability files to configure permissions. 
- **Filesystem (`fs`)**: Must be configured with scopes to read/write/list files. We allow access to the `$HOME` folder recursively.
- **Shell (`shell`)**: Must configure allowed executable commands. We whitelist `aether-ai`, `aether`, `node`, and `npx` with arbitrary arguments to support CLI execution modes.
- **Dialog (`dialog`)**: Allows file open/save dialog native system windows.

```json
{
  "$schema": "../node_modules/@tauri-apps/cli/schema-capability.json",
  "identifier": "default",
  "description": "Default capabilities for the Aether AI Desktop IDE",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "dialog:allow-open",
    "dialog:allow-save",
    {
      "identifier": "fs:allow-read-dir",
      "allow": [
        { "path": "$HOME/**/*" },
        { "path": "**/*" }
      ]
    },
    {
      "identifier": "fs:allow-read-text-file",
      "allow": [
        { "path": "$HOME/**/*" },
        { "path": "**/*" }
      ]
    },
    {
      "identifier": "fs:allow-write-text-file",
      "allow": [
        { "path": "$HOME/**/*" },
        { "path": "**/*" }
      ]
    },
    "fs:allow-exists",
    "fs:allow-stat",
    {
      "identifier": "shell:allow-execute",
      "allow": [
        {
          "name": "aether-ai",
          "cmd": "aether-ai",
          "args": true
        },
        {
          "name": "aether",
          "cmd": "aether",
          "args": true
        },
        {
          "name": "node",
          "cmd": "node",
          "args": true
        },
        {
          "name": "npx",
          "cmd": "npx",
          "args": true
        }
      ]
    }
  ]
}
```

---

## 6. Interface Alignment & JS API Reference
The frontend components in subsequent milestones (M2-M4) will interface with the plugins as follows:

1. **File Operations (Explorer & Editor)**:
   ```javascript
   import { readTextFile, writeTextFile, readDir } from "@tauri-apps/plugin-fs";
   
   // Read
   const content = await readTextFile("/path/to/file.txt");
   // Write
   await writeTextFile("/path/to/file.txt", "updated contents");
   // List dir
   const entries = await readDir("/path/to/dir");
   ```
2. **Native Dialogs (Explorer)**:
   ```javascript
   import { open } from "@tauri-apps/plugin-dialog";
   
   const selectedPath = await open({
     directory: true,
     multiple: false,
     title: "Select Project Directory"
   });
   ```
3. **CLI Execution (Console)**:
   ```javascript
   import { Command } from "@tauri-apps/plugin-shell";
   
   const command = Command.create("aether-ai", ["--prompt", userInput]);
   command.on("close", data => console.log(`Command exited with code ${data.code}`));
   command.stdout.on("data", chunk => streamStdout(chunk));
   command.stderr.on("data", chunk => streamStderr(chunk));
   
   const child = await command.spawn();
   ```

---

## 7. Recommended Implementation Plan for Worker
To execute Milestone M1, the Worker should follow these concrete steps in order:

1. **Create the files** in the root workspace exactly as specified:
   - `package.json`
   - `vite.config.js`
   - `index.html`
   - `.gitignore` (standard gitignore for rust/node/vite)
2. **Create the backend structure** inside `src-tauri/`:
   - `src-tauri/Cargo.toml`
   - `src-tauri/build.rs`
   - `src-tauri/src/main.rs`
   - `src-tauri/tauri.conf.json`
   - `src-tauri/capabilities/default.json`
3. **Initialize basic icons**: Create placeholder icons in `src-tauri/icons/` so the bundler does not error out.
4. **Install Frontend Dependencies**:
   - Run `npm install` in the root directory.
5. **Validate & Build**:
   - Run `npm run build` to ensure the Vite configuration builds the frontend properly.
   - Run `npm run tauri dev` or `cargo build --manifest-path src-tauri/Cargo.toml` to ensure the Rust backend compiles and registers the plugins correctly.
