/**
 * proposed_tauri-mock.js
 * 
 * Injected script for Playwright E2E tests to mock Tauri 2.0 IPC,
 * File System (@tauri-apps/plugin-fs) and Shell (@tauri-apps/plugin-shell).
 * 
 * Inject this script before the page loads using Playwright's page.addInitScript().
 */

(function () {
  // 1. Virtual Filesystem (VFS)
  const virtualFs = {
    // Directories
    "/project": { isDir: true },
    "/project/src": { isDir: true },
    "/project/styles": { isDir: true },
    
    // Files
    "/project/index.html": {
      isDir: false,
      content: `<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="./styles/theme.css">
</head>
<body>
  <div id="app"></div>
  <script src="./main.js" type="module"></script>
</body>
</html>`
    },
    "/project/src/main.js": {
      isDir: false,
      content: `console.log("Welcome to Aether AI IDE!");`
    },
    "/project/src/explorer.js": {
      isDir: false,
      content: `export function initExplorer() { console.log("Explorer initialized"); }`
    },
    "/project/styles/theme.css": {
      isDir: false,
      content: `:root { --base-bg: #060608; --accent-color: #00ffcc; --text-color: #ffffff; }`
    },
    "/project/package.json": {
      isDir: false,
      content: `{
  "name": "aether-app",
  "version": "0.1.0",
  "dependencies": {
    "monaco-editor": "^0.45.0"
  }
}`
    }
  };

  // Helper to normalize paths (e.g. resolve relative steps, strip trailing slash)
  function normalizePath(path) {
    if (!path) return "/";
    let p = path.replace(/\\/g, "/");
    if (p.endsWith("/") && p.length > 1) {
      p = p.slice(0, -1);
    }
    return p;
  }

  // 2. Mock Event Listeners Registry
  const listeners = new Map();
  window.__mockListeners = listeners; // expose to Playwright for event triggers

  // Playwright trigger helper
  window.mockTauriEmit = (event, payload) => {
    // 1. Call listeners registered via window.__TAURI_INTERNALS__.listen
    const handlers = listeners.get(event) || [];
    for (const handler of handlers) {
      try {
        handler({ event, payload });
      } catch (e) {
        console.error(`Error in event listener for ${event}:`, e);
      }
    }

    // 2. Call listeners registered via Tauri 2.0 callback bridge (window.__tauri_events__)
    if (window.__tauri_events__ && window.__tauri_events__[event]) {
      const eventCallbacks = window.__tauri_events__[event];
      for (const cb of eventCallbacks) {
        try {
          cb({ payload });
        } catch (e) {
          console.error(`Error in __tauri_events__ callback for ${event}:`, e);
        }
      }
    }
  };

  // 3. Command Spawning Simulation (aether-ai CLI runner)
  let nextPid = 2000;
  
  function simulateCommandExecution(pid, program, args) {
    const stdoutEvent = `plugin:shell|stdout|${pid}`;
    const stderrEvent = `plugin:shell|stderr|${pid}`;
    const termEvent = `plugin:shell|terminated|${pid}`;

    // Extract prompt from command args
    let prompt = "";
    if (args) {
      const promptIdx = args.indexOf("--prompt");
      if (promptIdx !== -1 && promptIdx + 1 < args.length) {
        prompt = args[promptIdx + 1];
      } else {
        prompt = args.join(" ");
      }
    }

    // Determine mock streaming output based on input
    let outputLines = [];
    let isError = false;

    const normalizedPrompt = prompt.toLowerCase();
    if (normalizedPrompt.includes("error") || normalizedPrompt.includes("fail")) {
      outputLines = [
        "AETHER COMMAND ERROR:",
        "Critical dependency missing: 'aether-cli-core'",
        "Process terminated with exit code 1."
      ];
      isError = true;
    } else if (normalizedPrompt.includes("help") || normalizedPrompt.includes("-h")) {
      outputLines = [
        "Aether AI Assistant CLI v1.2.0",
        "Usage: aether-ai --prompt <input_text>",
        "",
        "Options:",
        "  --prompt, -p   Input text prompt for the AI model",
        "  --version, -v  Display current version",
        "  --help, -h     Show this help documentation"
      ];
    } else if (normalizedPrompt.includes("code") || normalizedPrompt.includes("function")) {
      outputLines = [
        "Analyzing workspace structure...",
        "Found 5 active source files.",
        "Generating request code solution:",
        "",
        "```javascript",
        "// Cyberpunk API server",
        "const http = require('http');",
        "const server = http.createServer((req, res) => {",
        "  res.writeHead(200, { 'Content-Type': 'application/json' });",
        "  res.end(JSON.stringify({ status: 'active', system: 'cyberpunk-ide' }));",
        "});",
        "server.listen(1337);",
        "```",
        "",
        "Operation completed successfully."
      ];
    } else {
      outputLines = [
        `[aether-ai] Connected to neural core.`,
        `[aether-ai] Prompt: "${prompt}"`,
        `[aether-ai] Scanning local workspace...`,
        `[aether-ai] Generating neural response...`,
        `[aether-ai] Done. Check Monaco Editor tab.`
      ];
    }

    let lineIndex = 0;
    function sendLine() {
      if (lineIndex < outputLines.length) {
        const line = outputLines[lineIndex] + "\n";
        const encoder = new TextEncoder();
        const payload = {
          // Send as array of bytes (Uint8Array format expected by Tauri's plugin-shell)
          data: Array.from(encoder.encode(line))
        };
        
        window.mockTauriEmit(isError ? stderrEvent : stdoutEvent, payload);
        lineIndex++;
        setTimeout(sendLine, 60); // Stream simulation delay
      } else {
        // Dispatch process termination
        window.mockTauriEmit(termEvent, { code: isError ? 1 : 0, signal: null });
      }
    }

    // Start streaming after a short startup delay
    setTimeout(sendLine, 100);
  }

  // 4. Master Invoke Interceptor
  async function handleInvoke(cmd, args) {
    console.log(`[Tauri Mock] Invoke called: ${cmd}`, args);

    // --- FS PLUGIN MOCKS ---
    if (cmd === "plugin:fs|read_text_file" || cmd === "plugin:fs|readTextFile") {
      const path = normalizePath(args.path);
      if (virtualFs[path] && !virtualFs[path].isDir) {
        return virtualFs[path].content;
      }
      throw new Error(`File not found: ${path}`);
    }

    if (cmd === "plugin:fs|write_text_file" || cmd === "plugin:fs|writeTextFile") {
      const path = normalizePath(args.path);
      // Content may be a string or a byte array
      let contentStr = "";
      if (typeof args.contents === "string") {
        contentStr = args.contents;
      } else if (Array.isArray(args.contents) || args.contents instanceof Uint8Array) {
        contentStr = new TextDecoder().decode(new Uint8Array(args.contents));
      }
      
      virtualFs[path] = { isDir: false, content: contentStr };
      console.log(`[Tauri Mock VFS] File written: ${path}`, contentStr);
      return;
    }

    if (cmd === "plugin:fs|exists") {
      const path = normalizePath(args.path);
      return !!virtualFs[path];
    }

    if (cmd === "plugin:fs|mkdir") {
      const path = normalizePath(args.path);
      virtualFs[path] = { isDir: true };
      return;
    }

    if (cmd === "plugin:fs|remove_file" || cmd === "plugin:fs|removeFile") {
      const path = normalizePath(args.path);
      if (virtualFs[path]) {
        delete virtualFs[path];
        return;
      }
      throw new Error(`File not found: ${path}`);
    }

    if (cmd === "plugin:fs|read_dir" || cmd === "plugin:fs|readDir") {
      const targetDir = normalizePath(args.path);
      const entries = [];
      const keys = Object.keys(virtualFs);

      for (const k of keys) {
        if (k.startsWith(targetDir) && k !== targetDir) {
          const relative = k.slice(targetDir.length).replace(/^\//, "");
          const firstSegment = relative.split("/")[0];
          
          if (!firstSegment) continue;
          
          const fullEntryPath = normalizePath(targetDir + "/" + firstSegment);
          const isDir = virtualFs[fullEntryPath]?.isDir || false;
          
          // Deduplicate entries
          if (!entries.some(e => e.name === firstSegment)) {
            entries.push({
              name: firstSegment,
              isDirectory: isDir,
              isFile: !isDir,
              isSymlink: false
            });
          }
        }
      }
      return entries;
    }

    // --- SHELL PLUGIN MOCKS ---
    if (cmd === "plugin:shell|spawn") {
      const pid = nextPid++;
      console.log(`[Tauri Mock Shell] Spawning command: ${args.program} with args:`, args.args);
      
      simulateCommandExecution(pid, args.program, args.args);
      return pid; // Return PID handle to frontend
    }

    if (cmd === "plugin:shell|execute") {
      console.log(`[Tauri Mock Shell] Executing command synchronously: ${args.program}`);
      // Simple synchronous execution fallback
      if (args.program === "aether-ai") {
        return {
          code: 0,
          stdout: "Aether AI CLI execute completed.",
          stderr: ""
        };
      }
      return { code: 0, stdout: "", stderr: "" };
    }

    if (cmd === "plugin:shell|kill") {
      console.log(`[Tauri Mock Shell] Killing process PID: ${args.pid}`);
      // Emit terminated immediately
      window.mockTauriEmit(`plugin:shell|terminated|${args.pid}`, { code: -1, signal: "SIGKILL" });
      return;
    }

    // --- EVENT SYSTEM MOCKS ---
    if (cmd === "plugin:event|listen") {
      const { event, handlerId } = args;
      if (!window.__tauri_events__) window.__tauri_events__ = {};
      if (!window.__tauri_events__[event]) window.__tauri_events__[event] = [];
      
      // Keep track of the handler by wrapping it
      const callback = (e) => {
        // Tauri's event listener expects payload inside an event structure
        if (window.__tauri_events__[event]) {
          // Locate the global handler
          const cbName = `_${handlerId}`;
          if (typeof window[cbName] === "function") {
            window[cbName](e);
          }
        }
      };
      
      window.__tauri_events__[event].push(callback);
      return handlerId;
    }

    if (cmd === "plugin:event|unlisten") {
      const { event, handlerId } = args;
      // Cleanup handler
      if (window.__tauri_events__ && window.__tauri_events__[event]) {
        delete window[`_${handlerId}`];
      }
      return;
    }

    // --- OTHER FALLBACKS ---
    console.warn(`[Tauri Mock] Unhandled invoke cmd: ${cmd}`);
    return null;
  }

  // 5. Inject into Globals
  window.__TAURI_INTERNALS__ = window.__TAURI_INTERNALS__ || {};
  window.__TAURI_INTERNALS__.invoke = handleInvoke;
  
  window.__TAURI_INTERNALS__.listen = async (event, callback) => {
    if (!listeners.has(event)) {
      listeners.set(event, []);
    }
    listeners.get(event).push(callback);
    return () => {
      const list = listeners.get(event) || [];
      listeners.set(event, list.filter(cb => cb !== callback));
    };
  };

  // Mock standard Tauri IPC entry point for direct webview bindings
  window.__tauri_ipc = async (message) => {
    const { cmd, callback, error, payload } = message;
    try {
      const result = await handleInvoke(cmd, payload);
      if (typeof callback === "number" && typeof window[`_${callback}`] === "function") {
        window[`_${callback}`](result);
        delete window[`_${callback}`];
        delete window[`_${error}`];
      }
    } catch (err) {
      if (typeof error === "number" && typeof window[`_${error}`] === "function") {
        window[`_${error}`](err instanceof Error ? err.message : String(err));
        delete window[`_${callback}`];
        delete window[`_${error}`];
      }
    }
  };

  console.log("[Tauri Mock] Tauri 2.0 IPC mock environment successfully initialized in window scope.");
})();
