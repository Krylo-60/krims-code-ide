/**
 * Tauri 2.0 IPC Mocking Layer for Playwright E2E Testing
 * This script is injected into the page context via page.addInitScript.
 * It intercepts Tauri IPC calls and simulates file system and shell plugin behavior.
 */

(function () {
  // Event listeners registry
  window.__MOCK_LISTENERS__ = window.__MOCK_LISTENERS__ || {};
  
  // Channels registry for Tauri 2.0
  window.__TAURI_INTERNALS__ = window.__TAURI_INTERNALS__ || {
    channels: {}
  };

  // Mock File System State
  window.__MOCK_FS__ = window.__MOCK_FS__ || {
    "/workspace/package.json": JSON.stringify({
      name: "mock-cyberpunk-app",
      version: "1.0.0",
      dependencies: {
        "vite": "^5.0.0"
      }
    }, null, 2),
    "/workspace/src/main.js": "console.log('Welcome to Aether AI IDE shell!');",
    "/workspace/src/index.html": "<!DOCTYPE html>\n<html>\n<head>\n  <link rel=\"stylesheet\" href=\"../styles/theme.css\">\n</head>\n<body>\n  <div id=\"app\"></div>\n</body>\n</html>",
    "/workspace/styles/theme.css": ":root {\n  --bg-color: #060608;\n  --accent-color: #00ffcc;\n  --text-color: #ffffff;\n}",
    "/workspace/README.md": "# Aether AI Workspace\nThis is a mock workspace for E2E testing."
  };

  // Main IPC Interceptor
  window.__TAURI_IPC__ = async (message) => {
    const { cmd, callback, error, ...payload } = message;
    
    // Helper to trigger callback
    const resolve = (result) => {
      if (window[callback]) {
        window[callback](result);
        delete window[callback];
        delete window[error];
      }
    };

    const reject = (errMessage) => {
      if (window[error]) {
        window[error](errMessage);
        delete window[callback];
        delete window[error];
      }
    };

    try {
      switch (cmd) {
        // --- FILE SYSTEM PLUGIN MOCKS ---
        
        case 'plugin:fs|read_dir': {
          const { path } = payload;
          const targetPath = path === '.' || path === '' ? '/workspace' : path;
          
          if (targetPath === '/workspace') {
            resolve([
              { name: 'package.json', isDirectory: false, isFile: true, isSymlink: false },
              { name: 'src', isDirectory: true, isFile: false, isSymlink: false },
              { name: 'styles', isDirectory: true, isFile: false, isSymlink: false },
              { name: 'README.md', isDirectory: false, isFile: true, isSymlink: false }
            ]);
          } else if (targetPath === '/workspace/src') {
            resolve([
              { name: 'main.js', isDirectory: false, isFile: true, isSymlink: false },
              { name: 'index.html', isDirectory: false, isFile: true, isSymlink: false }
            ]);
          } else if (targetPath === '/workspace/styles') {
            resolve([
              { name: 'theme.css', isDirectory: false, isFile: true, isSymlink: false }
            ]);
          } else if (targetPath === '/workspace/empty') {
            resolve([]);
          } else {
            reject(`Directory not found: ${targetPath}`);
          }
          break;
        }

        case 'plugin:fs|read_file':
        case 'plugin:fs|read_text_file': {
          const { path } = payload;
          if (window.__MOCK_FS__[path] !== undefined) {
            resolve(window.__MOCK_FS__[path]);
          } else {
            reject(`File not found: ${path}`);
          }
          break;
        }

        case 'plugin:fs|write_file':
        case 'plugin:fs|write_text_file': {
          const { path, contents } = payload;
          window.__MOCK_FS__[path] = contents;
          // Trigger visual update event if there is any watcher
          if (window.__MOCK_LISTENERS__['fs-change']) {
            window.__MOCK_LISTENERS__['fs-change'].forEach(fn => fn({ payload: { path, type: 'modify' } }));
          }
          resolve(null);
          break;
        }

        case 'plugin:fs|exists': {
          const { path } = payload;
          const exists = window.__MOCK_FS__[path] !== undefined || 
                         ['/workspace', '/workspace/src', '/workspace/styles', '/workspace/empty'].includes(path);
          resolve(exists);
          break;
        }

        case 'plugin:fs|mkdir': {
          const { path } = payload;
          resolve(null);
          break;
        }

        case 'plugin:fs|remove': {
          const { path } = payload;
          if (window.__MOCK_FS__[path] !== undefined) {
            delete window.__MOCK_FS__[path];
          }
          resolve(null);
          break;
        }

        // --- DIALOG PLUGIN MOCKS ---
        
        case 'plugin:dialog|open': {
          resolve('/workspace');
          break;
        }

        // --- SHELL PLUGIN MOCKS ---
        
        case 'plugin:shell|spawn': {
          const { program, args, onEvent } = payload;
          const pid = Math.floor(Math.random() * 10000) + 1000;
          
          // Return PID synchronously
          resolve({ pid });

          // Helper to emit events to Tauri 2.0 Channels
          const emitChannel = (channelId, eventData) => {
            const cb = window.__TAURI_INTERNALS__.channels[channelId];
            if (cb) cb(eventData);
          };

          const encoder = new TextEncoder();

          // Simulating asynchronous process execution output
          setTimeout(() => {
            if (program === 'aether-ai') {
              const promptArgIndex = args.indexOf('--prompt');
              const prompt = promptArgIndex !== -1 ? args[promptArgIndex + 1] : '';

              // Send initial stdout
              emitChannel(onEvent, {
                event: 'Stdout',
                data: Array.from(encoder.encode(`\n>> aether-ai --prompt "${prompt}"`))
              });

              setTimeout(() => {
                emitChannel(onEvent, {
                  event: 'Stdout',
                  data: Array.from(encoder.encode(`\n[Aether] Processing instructions...\n`))
                });
              }, 150);

              setTimeout(() => {
                if (prompt.trim() === '') {
                  // Simulate an empty input failure or prompt validation failure
                  emitChannel(onEvent, {
                    event: 'Stderr',
                    data: Array.from(encoder.encode(`Error: Prompt cannot be empty.\n`))
                  });
                  emitChannel(onEvent, {
                    event: 'Terminated',
                    data: { code: 1, signal: null }
                  });
                } else if (prompt.toLowerCase().includes('error') || prompt.toLowerCase().includes('fail')) {
                  // Simulate execution error
                  emitChannel(onEvent, {
                    event: 'Stderr',
                    data: Array.from(encoder.encode(`[Aether] CRITICAL: Command execution failed.\n`))
                  });
                  emitChannel(onEvent, {
                    event: 'Terminated',
                    data: { code: 1, signal: null }
                  });
                } else if (prompt.toLowerCase().includes('huge') || prompt.toLowerCase().includes('large')) {
                  // Emit continuous stdout
                  emitChannel(onEvent, {
                    event: 'Stdout',
                    data: Array.from(encoder.encode(`[Aether] Outputting huge payload:\n` + 'X'.repeat(6000) + '\n'))
                  });
                  emitChannel(onEvent, {
                    event: 'Terminated',
                    data: { code: 0, signal: null }
                  });
                } else {
                  // Normal AI stream response
                  emitChannel(onEvent, {
                    event: 'Stdout',
                    data: Array.from(encoder.encode(`[Aether] AI Response: I have successfully analyzed the cyberpunk configuration.\n`))
                  });
                  emitChannel(onEvent, {
                    event: 'Terminated',
                    data: { code: 0, signal: null }
                  });
                }
              }, 400);
            } else {
              // General command execution fallback
              emitChannel(onEvent, {
                event: 'Stdout',
                data: Array.from(encoder.encode(`Mock spawn executed: ${program} ${args.join(' ')}\n`))
              });
              emitChannel(onEvent, {
                event: 'Terminated',
                data: { code: 0, signal: null }
              });
            }
          }, 50);

          break;
        }

        // --- EVENT SYSTEM MOCKS ---
        
        case 'plugin:event|listen': {
          const { event, handler } = payload;
          if (!window.__MOCK_LISTENERS__[event]) {
            window.__MOCK_LISTENERS__[event] = [];
          }
          window.__MOCK_LISTENERS__[event].push(handler);
          resolve(Math.floor(Math.random() * 1000000));
          break;
        }

        default:
          console.warn(`Unmocked Tauri IPC command: ${cmd}`, payload);
          resolve(null);
      }
    } catch (err) {
      reject(err.message || String(err));
    }
  };

  // Define Tauri core global interface just in case the app references window.__TAURI__
  window.__TAURI__ = window.__TAURI__ || {
    core: {
      invoke: (cmd, args) => {
        return new Promise((resolve, reject) => {
          const callbackId = '_' + Math.random().toString(36).substr(2, 9);
          const errorId = '_' + Math.random().toString(36).substr(2, 9);
          window[callbackId] = (res) => {
            delete window[callbackId];
            delete window[errorId];
            resolve(res);
          };
          window[errorId] = (err) => {
            delete window[callbackId];
            delete window[errorId];
            reject(err);
          };
          window.__TAURI_IPC__({ cmd, callback: callbackId, error: errorId, ...args });
        });
      }
    }
  };
})();
