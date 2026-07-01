# Original User Request

## Initial Request — 2026-06-29T21:09:05Z

Build a lightweight, high-performance Tauri 2.0 desktop IDE shell wrapper that visually exposes the global npm engine `@krishivpb60/aether-ai-cli`.

Working directory: C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide
Integrity mode: benchmark

## Teamwork Subagent Matrix & Roles

### 1. THE PLANNER/ARCHITECT AGENT
- Establish an implementation task tracker mapping out a 3-panel workspace: Left (File Explorer), Center (Monaco Editor), Right (Aether Stream Console Interface).
- Design and apply a high-tech cyberpunk palette scheme matching the document theme: `#060608` deep dark background with `#00ffcc` neon green/teal accenting.

### 2. THE FRONTEND INTEGRATOR AGENT
- Scaffold the desktop app using Vite, HTML, and Vanilla JavaScript inside an npm-managed Tauri 2.0 blueprint.
- Configure `@tauri-apps/plugin-shell` permissions (and other required plugins, like `@tauri-apps/plugin-fs` or `@tauri-apps/plugin-dialog` if needed) inside `src-tauri/capabilities/default.json` and config files to safely run local system execution scopes.

### 3. THE BACKEND CORE AGENT
- Map a direct asynchronous bridge inside the frontend UI that catches user input, triggers the global system process `aether-ai --prompt "..."` using Tauri's `@tauri-apps/plugin-shell` Command API, and dynamically streams stdout updates directly into the Right Panel.
- Handle any necessary backend Rust commands if required, though native JS shell execution is preferred for lightness.

### 4. THE QUALITY AUDITOR AGENT
- Validate that all dependencies compile strictly via `npm install` and `npm run tauri dev` without hanging or raising runtime thread violations.
- Verify real-time terminal streaming of output from the shell execution.

---

## Detailed Requirements

### R1. 3-Panel Cyberpunk Workspace UI
- **Left Panel (File Explorer)**: A file explorer allowing users to browse and select files/directories on their local filesystem using Tauri's fs APIs.
- **Center Panel (Monaco Editor)**: A fully functional Monaco Editor loaded via CDN or local bundle, displaying the content of the selected file from the Left Panel, supporting syntax highlighting and editing.
- **Right Panel (Aether Stream Console)**: A terminal-like chat/console interface styled to match the cyberpunk aesthetic, where users can enter prompts to interact with the Aether AI engine.
- **Theme**: Cyberpunk (#00ffcc accenting #060608).

### R2. Tauri 2.0 Desktop App Scaffolding
- Initialize a Vite + Vanilla JS frontend inside the Tauri 2.0 project.
- Configure `@tauri-apps/plugin-shell` permissions inside `src-tauri/capabilities/default.json` to allow execution/spawn of the `aether-ai` command with variable arguments.
- Enable file system permissions (`fs:allow-read`, `fs:allow-write`, etc.) so the Monaco Editor can read and write files.

### R3. Asynchronous Execution Bridge (Process Runner)
- Catch user prompt input from the Right Panel console UI, run the global system command `aether-ai --prompt "<input>"`, and stream stdout/stderr updates in real-time.
- Ensure that we handle process lifecycle events (spawn, close, stdout, stderr, error).

### R4. Quality and Build Integrity
- Ensure the project builds, runs, and is stable under `npm run tauri dev`.
- Ensure zero compile/build/lint errors.

---

## Acceptance Criteria

### UI Layout & Aesthetics
- [ ] Left, Center, and Right panels are visible, with appropriate layout proportions.
- [ ] Theme applies `#060608` as base background and `#00ffcc` as primary neon accent.
- [ ] Monaco Editor loads successfully and displays contents of files clicked in the File Explorer.
- [ ] File Explorer successfully lists directories/files in the workspace path.

### Execution Bridge
- [ ] Console inputs trigger asynchronous invocation of `aether-ai --prompt "<input>"`.
- [ ] Shell plugin is configured to allow `aether-ai` execution safely.
- [ ] Output from the execution is streamed in real-time or printed chunk-by-chunk to the right panel console.

### Build and Launch
- [ ] Project executes successfully under `npm run tauri dev`.
- [ ] Zero compile/build errors.

## Follow-up — 2026-06-29T21:14:07Z

Hello! The user has approved the plan. I have updated the ACL capabilities file `src-tauri/capabilities/default.json` to include both 'shell:allow-execute' and 'shell:allow-spawn' permissions for 'aether-ai' and 'aether-ai.cmd'. Please instruct the Frontend and Backend agents to start building the 3-panel layout files (Left: File Explorer, Center: Monaco Editor, Right: Aether Stream Console Interface) and the asynchronous execution bridge now.
