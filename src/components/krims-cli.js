import { Command } from "@tauri-apps/plugin-shell";

export function initKrimsCli() {
  const runBtn = document.getElementById("krims-cli-run-btn");
  const inputEl = document.getElementById("krims-cli-input");
  const resultEl = document.getElementById("krims-cli-result");
  const statusEl = document.getElementById("krims-cli-status");

  if (!runBtn || !inputEl || !resultEl || !statusEl) return;

  runBtn.addEventListener("click", async () => {
    const promptText = inputEl.value.trim();
    if (!promptText) return;

    try {
      runBtn.disabled = true;
      runBtn.textContent = "Executing...";
      statusEl.style.display = "block";
      statusEl.textContent = "⚡ Running Krims Code CLI gateway...";
      resultEl.textContent = "Querying Krims AI gateway...";

      const isWindows = navigator.userAgent.includes("Windows");
      const cmdName = isWindows ? "krims-code.cmd" : "krims-code";
      
      const options = {};
      if (window.currentWorkspacePath) {
        options.cwd = window.currentWorkspacePath;
      }

      // Execute command
      const childProcess = await Command.create(cmdName, ["--prompt", promptText], options);
      const result = await childProcess.execute();

      statusEl.style.display = "none";
      runBtn.disabled = false;
      runBtn.textContent = "⚡ Execute CLI Prompt";

      if (result.code === 0) {
        resultEl.textContent = result.stdout || "Success (empty response)";
      } else {
        resultEl.textContent = `Error:\n${result.stderr || 'Execution failed'}`;
      }
    } catch (err) {
      console.error("Krims CLI panel error:", err);
      statusEl.style.display = "none";
      runBtn.disabled = false;
      runBtn.textContent = "⚡ Execute CLI Prompt";
      resultEl.textContent = `❌ Execution failed:\n${err.message || err}`;
    }
  });
}
