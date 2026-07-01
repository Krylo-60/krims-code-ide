## 2026-06-29T21:19:18Z
You are worker_m1_i2. Your role is teamwork_preview_worker.
Your working directory is: C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\worker_m1_i2.
Your task is to implement the fixes for Milestone M1 (Project Scaffolding & Configuration) inside C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide to pass E2E tests and forensic audit verification.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Please do the following:
1. Read C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\sub_orch_implementation\synthesis_m1_i2.md.
2. Create the folder `src/components/` and place an empty `.gitkeep` file inside.
3. Create `tests/e2e/mocks/mock-app/package.json` with the following content:
   {
     "type": "commonjs"
   }
4. Create a basic `README.md` at the project root explaining the workspace setup and how to run commands.
5. Apply the following modifications to:
   - `vite.config.js`: Add `base: "./"` under the defineConfig block.
   - `package.json`: Add `"test:e2e": "playwright test --config=tests/e2e/config/playwright.config.js"` to the "scripts" block.
   - `src-tauri/capabilities/default.json`: Add capability objects for `fs:allow-remove`, `fs:allow-rename`, and `fs:allow-copy` (allowing `**` path scope).
6. Run `npm run test:e2e` (or execute the playwright test directly if needed) to ensure the E2E tests and mock server execute successfully and do not crash on launch.
7. Record your changes and verification logs in C:\Users\naina\.gemini\antigravity\scratch\aether-ai-cli-ide\.agents\worker_m1_i2\handoff.md and notify the parent orchestrator via send_message.
