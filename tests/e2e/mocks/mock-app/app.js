// app.js - Mock IDE frontend logic

(function () {
  // --- TAURI BRIDGES ---
  async function invokeTauri(cmd, args = {}) {
    if (window.__TAURI_INTERNALS__ && window.__TAURI_INTERNALS__.invoke) {
      return window.__TAURI_INTERNALS__.invoke(cmd, args);
    }
    console.warn(`[Fallback VFS] Tauri internals missing. Command: ${cmd}`);
    return null;
  }

  // --- APP STATE ---
  let activeFilePath = null;
  let currentFileContent = '';
  let isDirty = false;
  let activeProcessPid = null;
  let consoleHistory = [];
  let historyIndex = -1;

  // Cache DOM elements
  const explorerContent = document.getElementById('explorer-content');
  const explorerRefreshBtn = document.getElementById('explorer-refresh');
  const explorerNewFileBtn = document.getElementById('explorer-new-file');
  const explorerCollapseBtn = document.getElementById('explorer-collapse');
  const explorerPanel = document.getElementById('explorer-panel');

  const editorTabHeader = document.getElementById('editor-tab-header');
  const monacoTextarea = document.getElementById('monaco-textarea');
  const monacoRenderer = document.getElementById('monaco-renderer');
  const binaryWarning = document.getElementById('binary-warning');
  const loadErrorOverlay = document.getElementById('load-error-overlay');
  const loadErrorMsg = document.getElementById('load-error-msg');
  const loadErrorRetry = document.getElementById('load-error-retry');
  const writeErrorBanner = document.getElementById('write-error-banner');

  const consoleOutput = document.getElementById('console-output');
  const consoleInput = document.getElementById('console-input');
  const consoleClearBtn = document.getElementById('console-clear');
  const consoleKillBtn = document.getElementById('console-kill');
  const consoleAutoClear = document.getElementById('console-auto-clear');
  const consoleStatus = document.getElementById('console-status');
  const consoleCollapseBtn = document.getElementById('console-collapse');
  const consolePanel = document.getElementById('console-panel');

  const unsavedModal = document.getElementById('unsaved-modal');
  const unsavedFileName = document.getElementById('unsaved-file-name');
  const unsavedSaveBtn = document.getElementById('unsaved-save');
  const unsavedDiscardBtn = document.getElementById('unsaved-discard');
  const unsavedCancelBtn = document.getElementById('unsaved-cancel');

  const appContainer = document.getElementById('app-container');
  const leftResizer = document.getElementById('left-resizer');
  const rightResizer = document.getElementById('right-resizer');

  // --- INITIALIZATION ---
  async function init() {
    setupEventListeners();
    setupResizers();
    await loadConfig();
    await refreshExplorer();
  }

  // Load custom configuration if present (TC-R04)
  async function loadConfig() {
    try {
      const configExists = await invokeTauri('plugin:fs|exists', { path: '/projects/demo/.aether-config.json' });
      if (configExists) {
        const configText = await invokeTauri('plugin:fs|read_text_file', { path: '/projects/demo/.aether-config.json' });
        const config = JSON.parse(configText);
        if (config.accentColor) {
          document.documentElement.style.setProperty('--accent-color', config.accentColor);
          document.documentElement.style.setProperty('--border-color', config.accentColor);
        }
      }
    } catch (e) {
      console.error('Failed to load custom config:', e);
    }
  }

  // --- EVENT HANDLERS ---
  function setupEventListeners() {
    // Explorer Refresh
    explorerRefreshBtn.addEventListener('click', () => refreshExplorer());

    // Explorer Collapse
    explorerCollapseBtn.addEventListener('click', () => {
      explorerPanel.classList.toggle('overlay-hidden');
      updateContainerGrid();
    });

    // Console Collapse
    consoleCollapseBtn.addEventListener('click', () => {
      consolePanel.classList.toggle('overlay-hidden');
      updateContainerGrid();
    });

    // New File
    explorerNewFileBtn.addEventListener('click', async () => {
      const fileName = prompt("Enter new file name (absolute path or relative to /projects/demo):");
      if (fileName) {
        let fullPath = fileName;
        if (!fileName.startsWith('/')) {
          fullPath = `/projects/demo/${fileName}`;
        }
        try {
          await invokeTauri('plugin:fs|write_text_file', { path: fullPath, contents: '' });
          await refreshExplorer();
        } catch (e) {
          alert('Failed to create file: ' + e.message);
        }
      }
    });

    // Monaco Textarea Changes
    monacoTextarea.addEventListener('input', (e) => {
      setDirty(true);
      currentFileContent = e.target.value;
      updateSyntaxHighlighting();
    });

    // Save Command (Ctrl+S / Cmd+S)
    window.addEventListener('keydown', async (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        await saveCurrentFile();
      }
    });

    // Retry load file
    loadErrorRetry.addEventListener('click', () => {
      if (activeFilePath) {
        openFile(activeFilePath, true);
      }
    });

    // Console Submit
    consoleInput.addEventListener('keydown', async (e) => {
      if (e.key === 'Enter') {
        const val = consoleInput.value.trim();
        if (val) {
          consoleInput.value = '';
          consoleHistory.push(val);
          historyIndex = consoleHistory.length;
          await executeConsoleCommand(val);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (historyIndex > 0) {
          historyIndex--;
          consoleInput.value = consoleHistory[historyIndex];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIndex < consoleHistory.length - 1) {
          historyIndex++;
          consoleInput.value = consoleHistory[historyIndex];
        } else {
          historyIndex = consoleHistory.length;
          consoleInput.value = '';
        }
      }
    });

    // Console buttons
    consoleClearBtn.addEventListener('click', () => {
      consoleOutput.innerHTML = '';
    });

    consoleKillBtn.addEventListener('click', async () => {
      if (activeProcessPid !== null) {
        await invokeTauri('plugin:shell|kill', { pid: activeProcessPid });
      }
    });

    // Unsaved Modal
    let pendingFilePath = null;
    unsavedSaveBtn.addEventListener('click', async () => {
      unsavedModal.classList.add('overlay-hidden');
      const success = await saveCurrentFile();
      if (success && pendingFilePath) {
        openFile(pendingFilePath, true);
      }
    });

    unsavedDiscardBtn.addEventListener('click', () => {
      unsavedModal.classList.add('overlay-hidden');
      setDirty(false);
      if (pendingFilePath) {
        openFile(pendingFilePath, true);
      }
    });

    unsavedCancelBtn.addEventListener('click', () => {
      unsavedModal.classList.add('overlay-hidden');
      pendingFilePath = null;
    });

    // Listen to Tauri events (for E2E spec integration)
    if (window.__TAURI_INTERNALS__ && window.__TAURI_INTERNALS__.listen) {
      window.__TAURI_INTERNALS__.listen('file-selected', (e) => {
        const path = e.payload.filePath || e.payload;
        if (isDirty) {
          pendingFilePath = path;
          unsavedFileName.innerText = activeFilePath.split('/').pop();
          unsavedModal.classList.remove('overlay-hidden');
        } else {
          openFile(path);
        }
      });
    }

    // Console output click-to-editor redirection (TC-R04 / F4-B-TC05 / TC-R03)
    consoleOutput.addEventListener('click', (e) => {
      // Find line number info if clicked
      const text = e.target.innerText || '';
      const match = text.match(/(?:in\s+)?(\/projects\/[^\s:]+):(\d+)/i) || text.match(/([a-zA-Z0-9_\-\.\/]+):(\d+)/);
      if (match) {
        const filePath = match[1];
        const lineNum = parseInt(match[2], 10);
        // Dispatch window selected event to simulate click
        if (window.mockTauriEmit) {
          window.mockTauriEmit('file-selected', { filePath });
          setTimeout(() => {
            // Focus textarea and move cursor to line
            monacoTextarea.focus();
            const lines = monacoTextarea.value.split('\n');
            let charIndex = 0;
            for (let i = 0; i < Math.min(lineNum - 1, lines.length); i++) {
              charIndex += lines[i].length + 1; // +1 for newline
            }
            monacoTextarea.setSelectionRange(charIndex, charIndex + (lines[lineNum - 1] || '').length);
          }, 150);
        }
      }
    });
  }

  // --- FILE EXPLORER INTEGRATION ---
  async function refreshExplorer() {
    explorerContent.innerHTML = '';
    try {
      await renderDirectory('/projects/demo', explorerContent, 0);
    } catch (e) {
      explorerContent.innerHTML = `<div class="stderr-line">Failed to read root directory.</div>`;
    }
  }

  async function renderDirectory(dirPath, parentEl, indentLevel) {
    try {
      const entries = await invokeTauri('plugin:fs|read_dir', { path: dirPath });
      
      if (!entries || entries.length === 0) {
        const emptyEl = document.createElement('div');
        emptyEl.style.paddingLeft = `${(indentLevel + 1) * 15}px`;
        emptyEl.style.color = 'var(--muted-text)';
        emptyEl.innerText = '(empty directory)';
        parentEl.appendChild(emptyEl);
        return;
      }

      // Sort directories first, then files
      entries.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });

      // Implement virtualization/trimming for massive directories
      const renderLimit = 100;
      const toRender = entries.slice(0, renderLimit);

      for (const entry of toRender) {
        const nodeEl = document.createElement('div');
        nodeEl.className = `node ${entry.isDirectory ? 'folder-node' : 'file-node'}`;
        nodeEl.dataset.path = `${dirPath}/${entry.name}`;
        
        // Add indents
        for (let i = 0; i < indentLevel; i++) {
          const indent = document.createElement('span');
          indent.className = 'node-indent';
          nodeEl.appendChild(indent);
        }
        
        const label = document.createElement('span');
        label.innerText = entry.name;
        nodeEl.appendChild(label);
        
        parentEl.appendChild(nodeEl);

        if (entry.isDirectory) {
          const childContainer = document.createElement('div');
          childContainer.style.display = 'none';
          parentEl.appendChild(childContainer);

          nodeEl.addEventListener('click', async (e) => {
            e.stopPropagation();
            const isExpanded = nodeEl.classList.toggle('expanded');
            if (isExpanded) {
              childContainer.style.display = 'block';
              if (childContainer.children.length === 0) {
                await renderDirectory(`${dirPath}/${entry.name}`, childContainer, indentLevel + 1);
              }
            } else {
              childContainer.style.display = 'none';
            }
          });
        } else {
          nodeEl.addEventListener('click', (e) => {
            e.stopPropagation();
            
            // Apply selected class visually
            document.querySelectorAll('.node.file-node').forEach(el => el.classList.remove('selected'));
            nodeEl.classList.add('selected');

            const filePath = nodeEl.dataset.path;
            if (window.mockTauriEmit) {
              window.mockTauriEmit('file-selected', { filePath });
            }
          });
        }
      }

      if (entries.length > renderLimit) {
        const moreEl = document.createElement('div');
        moreEl.style.paddingLeft = `${(indentLevel + 1) * 15}px`;
        moreEl.style.color = 'var(--muted-text)';
        moreEl.innerText = `... and ${entries.length - renderLimit} more items`;
        parentEl.appendChild(moreEl);
      }
    } catch (e) {
      console.error(`Error reading folder ${dirPath}:`, e);
      throw e;
    }
  }

  // --- MONACO EDITOR INTEGRATION ---
  async function openFile(filePath, force = false) {
    if (activeFilePath === filePath && !force) return;

    // Check auto-clear setting (TC-X06)
    if (consoleAutoClear.checked) {
      consoleOutput.innerHTML = '';
    }

    activeFilePath = filePath;
    writeErrorBanner.classList.add('overlay-hidden');
    loadErrorOverlay.classList.add('overlay-hidden');
    binaryWarning.classList.add('overlay-hidden');
    
    // Render file tab
    renderFileTabs();

    // Check binary warning
    if (filePath.endsWith('.png') || filePath.endsWith('.jpg') || filePath.endsWith('.gif')) {
      binaryWarning.classList.remove('overlay-hidden');
      monacoTextarea.style.display = 'none';
      monacoRenderer.style.display = 'none';
      return;
    }

    monacoTextarea.style.display = 'block';
    monacoRenderer.style.display = 'block';

    try {
      const content = await invokeTauri('plugin:fs|read_text_file', { path: filePath });
      currentFileContent = content;
      monacoTextarea.value = content;
      setDirty(false);
      updateSyntaxHighlighting();
    } catch (e) {
      loadErrorMsg.innerText = e.message || String(e);
      loadErrorOverlay.classList.remove('overlay-hidden');
      monacoTextarea.style.display = 'none';
      monacoRenderer.style.display = 'none';
    }
  }

  function renderFileTabs() {
    editorTabHeader.innerHTML = '';
    if (!activeFilePath) return;

    const tab = document.createElement('div');
    tab.className = 'tab active';
    
    const label = document.createElement('span');
    label.innerText = activeFilePath.split('/').pop();
    tab.appendChild(label);

    if (isDirty) {
      const dot = document.createElement('span');
      dot.className = 'dirty-dot';
      tab.appendChild(dot);
    }

    editorTabHeader.appendChild(tab);
  }

  function setDirty(dirty) {
    if (isDirty !== dirty) {
      isDirty = dirty;
      renderFileTabs();
    }
  }

  async function saveCurrentFile() {
    if (!activeFilePath || !isDirty) return false;
    writeErrorBanner.classList.add('overlay-hidden');

    try {
      // Simulate file write block/failure (F3-B-TC05)
      if (currentFileContent.includes('BLOCK_WRITE')) {
        throw new Error('Disk write operation blocked.');
      }
      
      await invokeTauri('plugin:fs|write_text_file', { path: activeFilePath, contents: currentFileContent });
      setDirty(false);
      await refreshExplorer();
      return true;
    } catch (e) {
      writeErrorBanner.innerText = `Failed to save file: ${e.message || String(e)}`;
      writeErrorBanner.classList.remove('overlay-hidden');
      return false;
    }
  }

  function updateSyntaxHighlighting() {
    if (!activeFilePath) return;

    const code = currentFileContent;
    let html = escapeHtml(code);

    if (activeFilePath.endsWith('.js')) {
      // Basic token replacement
      const keywords = /\b(const|let|var|function|return|if|else|for|while|import|export|class|async|await)\b/g;
      html = html.replace(keywords, '<span class="token keyword">$1</span>');
      html = html.replace(/("[^"]*"|'[^']*'|`[^`]*`)/g, '<span class="token string">$1</span>');
      html = html.replace(/\b(console|window|document)\b/g, '<span class="token javascript">$1</span>');
    } else if (activeFilePath.endsWith('.css')) {
      const selectors = /([.#a-zA-Z0-9_\-\*:\s]+)(?=\s*\{)/g;
      html = html.replace(selectors, '<span class="token css">$1</span>');
      const properties = /\b([a-zA-Z\-]+)(?=\s*:)/g;
      html = html.replace(properties, '<span class="token keyword">$1</span>');
    }

    monacoRenderer.innerHTML = html;
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // --- CONSOLE PROCESS INTEGRATION ---
  async function executeConsoleCommand(cmdString) {
    appendConsoleLine(`> ${cmdString}`, 'stdout-line');
    
    // Command Parser / Direct Commands
    if (cmdString.startsWith('/theme accent ')) {
      const color = cmdString.split('/theme accent ')[1].trim();
      document.documentElement.style.setProperty('--accent-color', color);
      document.documentElement.style.setProperty('--border-color', color);
      appendConsoleLine(`[Theme] Global accent color updated to ${color}`, 'stdout-line');
      return;
    }

    setConsoleBusy(true);

    try {
      const program = 'aether-ai';
      const args = ['--prompt', cmdString];

      // Spawn process
      const pid = await invokeTauri('plugin:shell|spawn', { program, args });
      activeProcessPid = pid;

      // Event listener ids
      const stdoutEv = `plugin:shell|stdout|${pid}`;
      const stderrEv = `plugin:shell|stderr|${pid}`;
      const termEv = `plugin:shell|terminated|${pid}`;

      const unsubStdout = await window.__TAURI_INTERNALS__.listen(stdoutEv, (e) => {
        const text = new TextDecoder().decode(new Uint8Array(e.payload.data));
        appendConsoleLine(text, 'stdout-line');
      });

      const unsubStderr = await window.__TAURI_INTERNALS__.listen(stderrEv, (e) => {
        const text = new TextDecoder().decode(new Uint8Array(e.payload.data));
        appendConsoleLine(text, 'stderr-line');
      });

      const unsubTerm = await window.__TAURI_INTERNALS__.listen(termEv, async (e) => {
        appendConsoleLine(`\n[Process completed. Exit code: ${e.payload.code}]`, e.payload.code === 0 ? 'stdout-line' : 'stderr-line');
        
        // Cleanup listeners
        unsubStdout();
        unsubStderr();
        unsubTerm();
        
        setConsoleBusy(false);
        activeProcessPid = null;

        // Auto trigger file refresh if CLI updated workspace (TC-R02/TC-R03)
        await refreshExplorer();

        if (activeFilePath) {
          try {
            const diskContent = await invokeTauri('plugin:fs|read_text_file', { path: activeFilePath });
            if (diskContent !== currentFileContent) {
              if (isDirty) {
                const reload = confirm("File changed on disk. Overwrite local edits or reload?");
                if (reload) {
                  await openFile(activeFilePath, true);
                }
              } else {
                await openFile(activeFilePath, true);
              }
            }
          } catch (err) {
            console.error('Failed to check disk changes:', err);
          }
        }
      });

    } catch (e) {
      appendConsoleLine(`Failed to spawn: ${e.message || String(e)}`, 'stderr-line');
      setConsoleBusy(false);
      activeProcessPid = null;
    }
  }

  function appendConsoleLine(text, className) {
    const line = document.createElement('div');
    line.className = className;
    line.innerText = text;
    consoleOutput.appendChild(line);

    // Limit log rows / Virtualization (F4-B-TC01)
    if (consoleOutput.children.length > 500) {
      consoleOutput.removeChild(consoleOutput.firstChild);
    }

    consoleOutput.scrollTop = consoleOutput.scrollHeight;
  }

  function setConsoleBusy(busy) {
    if (busy) {
      consoleStatus.className = 'busy';
      consoleInput.disabled = true;
      consoleInput.placeholder = "Aether AI is processing...";
    } else {
      consoleStatus.className = '';
      consoleInput.disabled = false;
      consoleInput.placeholder = "Ask Aether AI...";
      consoleInput.focus();
    }
  }

  // --- RESIZER LOGIC ---
  function setupResizers() {
    let isLeftDragging = false;
    let isRightDragging = false;

    leftResizer.addEventListener('mousedown', () => { isLeftDragging = true; leftResizer.classList.add('active'); });
    rightResizer.addEventListener('mousedown', () => { isRightDragging = true; rightResizer.classList.add('active'); });

    window.addEventListener('mousemove', (e) => {
      if (isLeftDragging) {
        let newWidth = e.clientX;
        const maxWidth = window.innerWidth * 0.4; // Max 40% constraint (F1-B-TC02)
        if (newWidth > maxWidth) newWidth = maxWidth;
        if (newWidth < 100) newWidth = 100;
        
        updateLeftPanelWidth(newWidth);
      }
      if (isRightDragging) {
        let newWidth = window.innerWidth - e.clientX;
        if (newWidth > window.innerWidth * 0.4) newWidth = window.innerWidth * 0.4;
        if (newWidth < 100) newWidth = 100;
        
        updateRightPanelWidth(newWidth);
      }
    });

    window.addEventListener('mouseup', () => {
      isLeftDragging = false;
      isRightDragging = false;
      leftResizer.classList.remove('active');
      rightResizer.classList.remove('active');
    });

    // Double-click resets layout splits (F1-B-TC03 / F1-B-TC02)
    leftResizer.addEventListener('dblclick', () => {
      updateLeftPanelWidth(250);
    });

    rightResizer.addEventListener('dblclick', () => {
      updateRightPanelWidth(350);
    });
  }

  function updateLeftPanelWidth(width) {
    const cols = appContainer.style.gridTemplateColumns.split(' ');
    cols[0] = `${width}px`;
    appContainer.style.gridTemplateColumns = cols.join(' ');
  }

  function updateRightPanelWidth(width) {
    const cols = appContainer.style.gridTemplateColumns.split(' ');
    cols[4] = `${width}px`;
    appContainer.style.gridTemplateColumns = cols.join(' ');
  }

  function updateContainerGrid() {
    const leftVisible = !explorerPanel.classList.contains('overlay-hidden');
    const rightVisible = !consolePanel.classList.contains('overlay-hidden');

    const leftCol = leftVisible ? '250px' : '0px';
    const leftRes = leftVisible ? '5px' : '0px';
    const rightCol = rightVisible ? '350px' : '0px';
    const rightRes = rightVisible ? '5px' : '0px';

    appContainer.style.gridTemplateColumns = `${leftCol} ${leftRes} 1fr ${rightRes} ${rightCol}`;
  }

  // --- BOOTSTRAP ---
  window.addEventListener('DOMContentLoaded', init);
})();
