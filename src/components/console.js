import { Command } from "@tauri-apps/plugin-shell";

export function initConsole() {
  const terminalInput = document.getElementById("terminal-input");
  const terminalOutput = document.getElementById("terminal-output");
  const clearBtn = document.getElementById("clear-terminal-btn");
  const toggleTerminalBtn = document.getElementById("toggle-terminal-btn");
  const terminalPanel = document.getElementById("terminal-panel");

  if (!terminalInput || !terminalOutput) return;

  // Toggle terminal collapsible state
  if (toggleTerminalBtn && terminalPanel) {
    toggleTerminalBtn.addEventListener("click", () => {
      terminalPanel.classList.toggle("collapsed");
    });
  }

  // Clear output log
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      terminalOutput.innerHTML = "";
    });
  }

  // Handle enter key press on input
  terminalInput.addEventListener("keydown", async (e) => {
    if (e.key === "Enter") {
      const commandString = terminalInput.value.trim();
      if (!commandString) return;

      terminalInput.value = "";
      
      // Print command entry in output logs
      writeLogLine(`> ${commandString}`, "info");

      if (commandString.toLowerCase() === "clear") {
        terminalOutput.innerHTML = "";
        return;
      }

      if (commandString.toLowerCase() === "help") {
        writeLogLine("💡 Supported Commands:\n - `krims-code --prompt <your query>`: Query the Krims AI Gateway.\n - `git <git arguments>`: Run workspace source control actions.\n - `clear`: Clear output screen.", "success");
        return;
      }

      // Parse commands
      const tokens = commandString.split(/\s+/);
      const mainCommand = tokens[0];
      const rawArgs = tokens.slice(1);

      try {
        let childProcess;
        
        if (mainCommand === "krims-code") {
          // GCM allows "krims-code" or "krims-code.cmd" on Windows. We use .cmd wrapper to be safe.
          const isWindows = navigator.userAgent.includes("Windows");
          const cmdName = isWindows ? "krims-code.cmd" : "krims-code";
          
          // Re-assemble prompts correctly
          let promptVal = rawArgs.join(" ");
          if (promptVal.startsWith("--prompt")) {
            promptVal = promptVal.replace("--prompt", "").trim();
          }
          
          writeLogLine("⚡ Querying Krims AI Router...", "info");
          childProcess = await Command.create(cmdName, ["--prompt", promptVal]);
        } else if (mainCommand === "git") {
          childProcess = await Command.create("git", rawArgs);
        } else if (["node", "npm", "python", "pip", "cargo", "rustc"].includes(mainCommand)) {
          childProcess = await Command.create(mainCommand, rawArgs);
        } else {
          writeLogLine(`❌ Command '${mainCommand}' is not registered or allowed by security policy.`, "err");
          return;
        }

        // Run command asynchronously and hook streams
        const result = await childProcess.execute();
        
        if (result.stdout) {
          writeLogLine(result.stdout, "success");
        }
        if (result.stderr) {
          writeLogLine(result.stderr, "err");
        }
      } catch (err) {
        console.error("Shell command error:", err);
        writeLogLine(`❌ Execution failed: ${err.message || err}`, "err");
      }
    }
  });

  function writeLogLine(text, type = "info") {
    const line = document.createElement("div");
    line.className = `terminal-log-line terminal-log-${type}`;
    line.textContent = text;
    terminalOutput.appendChild(line);
    
    // Auto-scroll output container
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
  }
}
