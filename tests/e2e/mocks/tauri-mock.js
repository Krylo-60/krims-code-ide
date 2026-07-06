/**
 * tauri-mock.js
 * 
 * Injected script for Playwright E2E tests to mock Tauri 2.0 IPC,
 * File System (@tauri-apps/plugin-fs) and Shell (@tauri-apps/plugin-shell).
 */
(function () {
  // 1. Virtual Filesystem (VFS)
  const defaultFs = {
    "/projects/demo": { isDir: true },
    "/projects/demo/src": { isDir: true },
    "/projects/demo/src/components": { isDir: true },
    "/projects/demo/src/main.js": { isDir: false, content: 'console.log("Hello, Aether AI!");' },
    "/projects/demo/main.js": { isDir: false, content: 'console.log("Hello, Aether AI!");' },
    "/projects/demo/package.json": { isDir: false, content: '{\n  "name": "aether-demo",\n  "version": "1.0.0"\n}' },
    "/projects/demo/README.md": { isDir: false, content: '# Cyberpunk IDE\nLoaded successfully.' },
    "/projects/demo/src/styles.css": { isDir: false, content: ':root {\n  --accent: #00ffcc;\n}' },
    "/projects/demo/src/components/explorer.js": { isDir: false, content: '// File explorer component' }
  };

  let virtualFs = defaultFs;
  try {
    const savedFs = sessionStorage.getItem('__E2E_VFS__');
    if (savedFs) {
      virtualFs = JSON.parse(savedFs);
    } else {
      sessionStorage.setItem('__E2E_VFS__', JSON.stringify(defaultFs));
    }
  } catch (e) {
    console.error('[Tauri Mock] Failed to load VFS from sessionStorage:', e);
  }

  function saveVfs() {
    try {
      sessionStorage.setItem('__E2E_VFS__', JSON.stringify(virtualFs));
    } catch (e) {
      console.error('[Tauri Mock] Failed to save VFS to sessionStorage:', e);
    }
  }

  // Helper to normalize paths
  function normalizePath(path) {
    if (!path) return "/";
    let p = path.replace(/\\/g, "/");
    if (p.endsWith("/") && p.length > 1) {
      p = p.slice(0, -1);
    }
    return p;
  }

  function ensureParentDirs(filePath) {
    const parts = filePath.split('/');
    let currentPath = '';
    for (let i = 1; i < parts.length - 1; i++) {
      currentPath += '/' + parts[i];
      if (!virtualFs[currentPath]) {
        virtualFs[currentPath] = { isDir: true };
      }
    }
  }

  // 2. Mock Event Listeners Registry
  const listeners = new Map();
  window.__mockListeners = listeners;

  window.mockTauriEmit = (event, payload) => {
    console.log(`[Tauri Mock Emit] Event: ${event}`, payload);
    const handlers = listeners.get(event) || [];
    for (const handler of handlers) {
      try {
        handler({ event, payload });
      } catch (e) {
        console.error(`Error in event listener for ${event}:`, e);
      }
    }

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

    let prompt = "";
    if (args) {
      const promptIdx = args.indexOf("--prompt");
      if (promptIdx !== -1 && promptIdx + 1 < args.length) {
        prompt = args[promptIdx + 1];
      } else {
        prompt = args.join(" ");
      }
    }

    let outputLines = [];
    let isError = false;

    const normalizedPrompt = prompt.toLowerCase();
    if (normalizedPrompt.includes("error") || normalizedPrompt.includes("fail") || normalizedPrompt.includes("trigger error")) {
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
    } else if (normalizedPrompt.includes("run script.js")) {
      outputLines = [
        "Aether AI execution started",
        "Running script.js...",
        "Output: script completed successfully."
      ];
    } else if (normalizedPrompt.includes("code") || normalizedPrompt.includes("function") || normalizedPrompt.includes("script.js")) {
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
    } else if (normalizedPrompt.includes("npm install")) {
      outputLines = [
        "npm install",
        "added 42 packages, and audited 43 packages in 1s",
        "found 0 vulnerabilities"
      ];
      setTimeout(() => {
        virtualFs["/projects/demo/package.json"] = {
          isDir: false,
          content: '{\n  "name": "aether-demo",\n  "version": "1.0.0",\n  "dependencies": {\n    "cyberpunk-ui": "^1.0.0"\n  }\n}'
        };
      }, 50);
    } else if (normalizedPrompt.includes("add icons to explorer.js")) {
      outputLines = [
        "Modifying explorer.js to add icon support...",
        "Successfully updated /projects/demo/src/components/explorer.js"
      ];
      // Side effect: update file in FS
      setTimeout(() => {
        virtualFs["/projects/demo/src/components/explorer.js"] = {
          isDir: false,
          content: "// File explorer component with custom icons\nconsole.log('Icons added');"
        };
      }, 50);
    } else if (normalizedPrompt.includes("init workspace")) {
      outputLines = [
        "Scaffolding project structure...",
        "Creating index.html...",
        "Creating src/main.js...",
        "Creating package.json...",
        "Workspace initialized."
      ];
      // Side effect: create files in VFS
      setTimeout(() => {
        virtualFs["/projects/demo/index.html"] = { isDir: false, content: "<!-- Scaffolded index.html -->" };
        virtualFs["/projects/demo/src/main.js"] = { isDir: false, content: "// Scaffolded main.js" };
        virtualFs["/projects/demo/package.json"] = { isDir: false, content: "{\n  \"name\": \"scaffolded-app\"\n}" };
      }, 50);
    } else if (normalizedPrompt.includes("long response")) {
      outputLines = [];
      for (let i = 0; i < 200; i++) {
        outputLines.push(`[aether-ai] Streaming long neural block line ${i}...`);
      }
    } else {
      outputLines = [
        `[aether-ai] Connected to neural core.`,
        `[aether-ai] Prompt: "${prompt}"`,
        `[aether-ai] Scanning local workspace...`,
        `[aether-ai] Generating neural response...`,
        `[aether-ai] Done. Response code 0.`
      ];
    }

    let lineIndex = 0;
    let timerId = null;

    function sendLine() {
      if (lineIndex < outputLines.length) {
        const line = outputLines[lineIndex] + "\n";
        const encoder = new TextEncoder();
        const payload = {
          data: Array.from(encoder.encode(line))
        };
        
        window.mockTauriEmit(isError ? stderrEvent : stdoutEvent, payload);
        lineIndex++;
        timerId = setTimeout(sendLine, 60);
      } else {
        window.mockTauriEmit(termEvent, { code: isError ? 1 : 0, signal: null });
      }
    }

    // Capture kill signal listener
    const cleanupKill = window.__TAURI_INTERNALS__.listen(`plugin:shell|kill|${pid}`, () => {
      if (timerId) clearTimeout(timerId);
      cleanupKill();
      window.mockTauriEmit(termEvent, { code: -1, signal: "SIGKILL" });
    });

    setTimeout(sendLine, 100);
  }

  // 4. Master Invoke Interceptor
  async function handleInvoke(cmd, args) {
    console.log(`[Tauri Mock] Invoke: ${cmd}`, args);

    if (cmd === "plugin:fs|read_text_file" || cmd === "plugin:fs|readTextFile") {
      const path = normalizePath(args.path);
      if (virtualFs[path] && !virtualFs[path].isDir) {
        return virtualFs[path].content;
      }
      throw new Error(`File not found: ${path}`);
    }

    if (cmd === "plugin:fs|write_text_file" || cmd === "plugin:fs|writeTextFile") {
      const path = normalizePath(args.path);
      ensureParentDirs(path);
      let contentStr = "";
      if (typeof args.contents === "string") {
        contentStr = args.contents;
      } else if (Array.isArray(args.contents) || args.contents instanceof Uint8Array) {
        contentStr = new TextDecoder().decode(new Uint8Array(args.contents));
      }
      virtualFs[path] = { isDir: false, content: contentStr };
      saveVfs();
      return;
    }

    if (cmd === "plugin:fs|exists") {
      const path = normalizePath(args.path);
      return !!virtualFs[path];
    }

    if (cmd === "plugin:fs|mkdir") {
      const path = normalizePath(args.path);
      virtualFs[path] = { isDir: true };
      saveVfs();
      return;
    }

    if (cmd === "plugin:fs|remove_file" || cmd === "plugin:fs|removeFile") {
      const path = normalizePath(args.path);
      if (virtualFs[path]) {
        delete virtualFs[path];
        saveVfs();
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

    if (cmd === "plugin:shell|spawn") {
      const pid = nextPid++;
      simulateCommandExecution(pid, args.program, args.args);
      return pid;
    }

    if (cmd === "plugin:shell|execute") {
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
      window.mockTauriEmit(`plugin:shell|terminated|${args.pid}`, { code: -1, signal: "SIGKILL" });
      return;
    }

    if (cmd === "plugin:event|listen") {
      const { event, handlerId } = args;
      if (!window.__tauri_events__) window.__tauri_events__ = {};
      if (!window.__tauri_events__[event]) window.__tauri_events__[event] = [];
      
      const callback = (e) => {
        if (window.__tauri_events__[event]) {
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
      if (window.__tauri_events__ && window.__tauri_events__[event]) {
        delete window[`_${handlerId}`];
      }
      return;
    }

    if (cmd.startsWith("plugin:dialog")) {
      return "/projects/demo/src/main.js";
    }

    console.warn(`[Tauri Mock] Unhandled invoke cmd: ${cmd}`);
    return null;
  }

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

  window.__E2E_FS_MOCK__ = {
    files: virtualFs,
    setFile: (path, content) => { ensureParentDirs(path); virtualFs[path] = { isDir: false, content }; saveVfs(); },
    getFile: (path) => virtualFs[path]?.content,
    deleteFile: (path) => { delete virtualFs[path]; saveVfs(); },
    setDirectory: (path) => { ensureParentDirs(path + '/dummy.txt'); virtualFs[path] = { isDir: true }; saveVfs(); },
    emitEvent: (name, payload) => window.mockTauriEmit(name, payload)
  };

  console.log("[Tauri Mock] Tauri 2.0 IPC mock environment successfully initialized.");
})();
