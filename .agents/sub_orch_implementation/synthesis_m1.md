# Synthesis Report: Milestone M1 Scaffolding

## Consensus
All three codebase explorers agree on the required files and configurations:
1. **Frontend package structure**: `package.json` and `vite.config.js` in the root.
   - Dependencies: `@tauri-apps/api`, `@tauri-apps/plugin-shell`, `@tauri-apps/plugin-fs`, `@tauri-apps/plugin-dialog` all at version `^2.0.0`.
   - DevDependencies: `@tauri-apps/cli` and `vite`.
2. **Backend Rust structure**: `src-tauri/Cargo.toml`, `src-tauri/build.rs`, `src-tauri/src/main.rs`, and `src-tauri/tauri.conf.json`.
   - Cargo crates: `tauri-plugin-shell`, `tauri-plugin-fs`, and `tauri-plugin-dialog`.
   - Plugin initialization in `main.rs`.
3. **Capabilities & Security**: `src-tauri/capabilities/default.json` mapping.
   - Whitelist `dialog:default`.
   - Whitelist `fs:allow-read`, `fs:allow-write`, `fs:allow-exists`, `fs:allow-mkdir`, `fs:allow-stat` for path `**`.
   - Whitelist `shell:allow-execute` with commands:
     - `aether-ai` (args: `["--prompt", { "validator": ".*" }]`)
     - `aether-ai.cmd` (args: `["--prompt", { "validator": ".*" }]`)
4. **Theme styling and bootstrap**: `index.html`, `src/main.js`, and `src/styles/theme.css` using `#060608` background and `#00ffcc` text.

## Resolved Conflicts / Details
- **Port config**: Explorer 2 suggests port 1420 (standard Tauri default) with `strictPort: true`. We will adopt port 1420 as it matches standard Tauri tooling.
- **Shell aliases**: Whitelisting both `aether-ai` and `aether-ai.cmd` is critical on Windows since the global npm package script resolves to a `.cmd` batch file.

## Action Plan for Worker
1. Scaffold package.json and vite.config.js.
2. Scaffold src-tauri/Cargo.toml, build.rs, main.rs, tauri.conf.json, and capabilities/default.json.
3. Setup basic skeleton HTML (`index.html`) and styling (`src/styles/theme.css`) to define the layout container.
4. Add basic assets (placeholder icons) under `src-tauri/icons/` to prevent Tauri build from failing.
5. Execute `npm install` and verify `npm run build` & `cargo check`.
