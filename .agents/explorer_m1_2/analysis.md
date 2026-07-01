# Milestone M1: Project Scaffolding & Configuration Analysis

## 1. Executive Summary
This report analyzes and recommends the exact project scaffolding, dependencies, and configuration files required for Milestone M1 (Vite + Vanilla JS + Tauri 2.0) of the **Aether AI Desktop IDE Shell**. The core architecture relies on Tauri 2.0's capability-based security model and separate plugin crates/npm packages for shell, filesystem, and dialog capabilities.

---

## 2. Recommended Directory Structure
In accordance with `PROJECT.md` layout, the following files and directories must be created in the empty root directory:

```
├── .agents/                        # Agent metadata (plans, progress, handoffs)
│   └── ...                         # Agent-specific directories
├── src/                            # Frontend source code
│   ├── components/                 # Component modules
│   │   ├── console.js              # Console UI & process execution bridge
│   │   ├── editor.js               # Monaco Editor integration
│   │   └── explorer.js             # File Explorer UI & FS interactions
│   ├── styles/                     # CSS stylesheets
│   │   └── theme.css               # Cyberpunk styling (Base background: #060608, Accent: #00ffcc)
│   ├── index.html                  # Main HTML skeleton
│   └── main.js                     # App bootstrapping and event routing
├── src-tauri/                      # Tauri 2.0 Rust backend
│   ├── capabilities/               # App permission capabilities
│   │   └── default.json            # Plugin permissions (shell, fs, dialog)
│   ├── icons/                      # Application icons (32x32.png, 128x128.png, etc.)
│   ├── src/
│   │   └── main.rs                 # Tauri main entrypoint
│   ├── build.rs                    # Tauri build script
│   ├── Cargo.toml                  # Rust dependencies configuration
│   └── tauri.conf.json             # Tauri project configuration
├── .gitignore                      # Git ignore patterns
├── package.json                    # NPM package configuration
└── vite.config.js                  # Vite configuration
```

---

## 3. Configuration & Dependency Specifications

### 3.1. package.json
Contains dependencies on Tauri 2.0 plugins and build/dev scripts.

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

### 3.2. vite.config.js
Configured to forward Tauri development env variables and set fixed port mapping.

```javascript
import { defineConfig } from "vite";

export default defineConfig({
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: true,
    hmr: {
      protocol: "ws",
      host: "localhost",
      port: 1430,
    },
  },
  envPrefix: ["VITE_", "TAURI_ENV_*"],
  build: {
    target: "esnext",
    minify: !process.env.TAURI_ENV_DEBUG ? "esbuild" : false,
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
```

### 3.3. src-tauri/Cargo.toml
Rust backend dependencies including separate Tauri 2.0 plugin crates.

```toml
[package]
name = "aether-ai-desktop-ide"
version = "0.1.0"
description = "Aether AI Desktop IDE Shell"
authors = ["Aether Team"]
edition = "2021"

[lib]
name = "aether_ai_desktop_ide_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "2.0.0", features = [] }

[dependencies]
tauri = { version = "2.0.0", features = [] }
tauri-plugin-shell = "2.0.0"
tauri-plugin-fs = "2.0.0"
tauri-plugin-dialog = "2.0.0"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
```

### 3.4. src-tauri/build.rs
```rust
fn main() {
    tauri_build::build();
}
```

### 3.5. src-tauri/src/main.rs
Main entry point where Tauri plugins are initialized.

```rust
// Prevents additional console window on Windows in release, do not remove!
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

### 3.6. src-tauri/tauri.conf.json
Project manifest outlining window configuration and build tasks.

```json
{
  "$schema": "../node_modules/@tauri-apps/cli/schema.json",
  "productName": "Aether AI Desktop IDE",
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
        "label": "main",
        "title": "Aether AI Desktop IDE",
        "width": 1200,
        "height": 800,
        "resizable": true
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
    ],
    "identifier": "com.aether.ide"
  }
}
```

### 3.7. src-tauri/capabilities/default.json
Window-specific capabilities defining granular access control for Tauri plugins.
- **Shell**: Permission to execute `aether-ai` (and `aether-ai.cmd` on Windows) with `--prompt` argument.
- **FS**: Read, write, check exists, create directories, and query stats across filesystem (wildcard `**`).
- **Dialog**: Default capabilities for open/save dialogs.

```json
{
  "$schema": "../gen/schemas/capability.json",
  "identifier": "default",
  "description": "Default capabilities for Aether AI Desktop IDE",
  "windows": [
    "main"
  ],
  "permissions": [
    "core:default",
    "dialog:default",
    {
      "identifier": "shell:allow-execute",
      "scope": [
        {
          "name": "run-aether",
          "cmd": "aether-ai",
          "args": [
            "--prompt",
            { "validator": ".*" }
          ]
        },
        {
          "name": "run-aether-cmd",
          "cmd": "aether-ai.cmd",
          "args": [
            "--prompt",
            { "validator": ".*" }
          ]
        }
      ]
    },
    {
      "identifier": "fs:allow-read",
      "scope": [
        "**"
      ]
    },
    {
      "identifier": "fs:allow-write",
      "scope": [
        "**"
      ]
    },
    {
      "identifier": "fs:allow-exists",
      "scope": [
        "**"
      ]
    },
    {
      "identifier": "fs:allow-mkdir",
      "scope": [
        "**"
      ]
    },
    {
      "identifier": "fs:allow-stat",
      "scope": [
        "**"
      ]
    }
  ]
}
```

---

## 4. Tauri 2.0 API Interaction Guidelines (Frontend)
To ensure the implementation agent uses the correct Tauri 2.0 APIs, the following import/usage code mappings must be followed:

### 4.1. File System Interactions
```javascript
// Correct Tauri 2.0 Import:
import { readTextFile, writeTextFile, exists, mkdir } from "@tauri-apps/plugin-fs";

// Read usage:
const content = await readTextFile(filePath);

// Write usage:
await writeTextFile(filePath, contents);
```

### 4.2. Process Execution (Shell Command)
```javascript
// Correct Tauri 2.0 Import:
import { Command } from "@tauri-apps/plugin-shell";

// Spawning 'run-aether' alias defined in capabilities scope:
const cmdAlias = navigator.userAgent.includes("Windows") ? "run-aether-cmd" : "run-aether";
const command = Command.create(cmdAlias, ["--prompt", userInput]);

command.stdout.on("data", (line) => {
  // Handle stream output line
});

command.stderr.on("data", (line) => {
  // Handle stream error line
});

command.on("close", (data) => {
  console.log(`Process exited with code ${data.code}`);
});

const child = await command.spawn();
```

### 4.3. Dialog Operations
```javascript
// Correct Tauri 2.0 Import:
import { open } from "@tauri-apps/plugin-dialog";

// Open directory select dialog:
const selectedPath = await open({
  directory: true,
  multiple: false,
  title: "Open Workspace Folder"
});
```

---

## 5. Verification Plan
To verify the scaffolding configuration:
1. Run `npm install` to download Vite and Tauri CLI.
2. Run `npm run tauri info` to print environment/system information and verify plugin version mismatch or config warnings.
3. Run `npm run tauri dev` or `cargo check` inside `src-tauri` to ensure Cargo can download the specified dependencies, parse `Cargo.toml`, compile the build script, and parse `tauri.conf.json` and capabilities successfully.
