import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";

let editorInstance = null;
let isScriptLoading = false;
let activeFilePath = null;
let saveTimeout = null;

// Helper to determine Monaco language IDs
function getLanguageFromExtension(fileName) {
  const ext = fileName.split(".").pop().toLowerCase();
  switch (ext) {
    case "js":
    case "mjs":
    case "cjs":
      return "javascript";
    case "ts":
      return "typescript";
    case "html":
    case "htm":
      return "html";
    case "css":
      return "css";
    case "json":
      return "json";
    case "py":
      return "python";
    case "rs":
      return "rust";
    case "md":
      return "markdown";
    case "sh":
    case "bash":
      return "shell";
    default:
      return "plaintext";
  }
}

// Dynamic Monaco script loader
function loadMonacoScript() {
  return new Promise((resolve, reject) => {
    if (window.require) {
      resolve();
      return;
    }
    if (isScriptLoading) {
      const interval = setInterval(() => {
        if (window.require) {
          clearInterval(interval);
          resolve();
        }
      }, 100);
      return;
    }
    isScriptLoading = true;
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs/loader.min.js";
    script.onload = () => {
      isScriptLoading = false;
      resolve();
    };
    script.onerror = (err) => {
      isScriptLoading = false;
      reject(err);
    };
    document.head.appendChild(script);
  });
}

export function initEditor() {
  const editorWorkspace = document.getElementById("editor-workspace-area");
  const editorPanel = document.getElementById("workspace-editor-panel");
  
  if (!editorPanel) return;

  // Setup global event listener for file selection
  window.addEventListener("file-selected", async (e) => {
    const filePath = e.detail.filePath;
    activeFilePath = filePath;
    
    try {
      // Show loading indicator
      editorPanel.innerHTML = '<div style="font-size: 12px; color: var(--accent-neon);">⚡ Loading file...</div>';
      
      const content = await readTextFile(filePath);
      const fileName = filePath.split(/[\\/]/).pop();
      const language = getLanguageFromExtension(fileName);

      // Ensure Monaco is loaded
      await loadMonacoScript();

      // Initialize Monaco Editor if not already initialized
      if (!editorInstance && window.require) {
        editorPanel.innerHTML = '<div id="monaco-editor-container"></div>';
        
        window.require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' } });
        window.require(['vs/editor/editor.main'], () => {
          editorInstance = window.monaco.editor.create(document.getElementById("monaco-editor-container"), {
            value: content,
            language: language,
            theme: "vs-dark",
            automaticLayout: true,
            tabSize: 2,
            fontSize: 12,
            fontFamily: "var(--font-cyber)",
            minimap: { enabled: true }
          });

          // Bind content change events for auto-saving
          editorInstance.onDidChangeModelContent(() => {
            triggerAutoSave();
          });
          
          updateStatusBarInfo(fileName, language);
        });
      } else if (editorInstance) {
        editorPanel.innerHTML = '<div id="monaco-editor-container"></div>';
        // Re-parent and set model details
        editorInstance.layout();
        
        const oldModel = editorInstance.getModel();
        if (oldModel) oldModel.dispose();

        const newModel = window.monaco.editor.createModel(content, language);
        editorInstance.setModel(newModel);
        
        // Re-attach content changes
        editorInstance.onDidChangeModelContent(() => {
          triggerAutoSave();
        });

        // Set window/header title
        const windowTitle = document.getElementById("window-title-text");
        if (windowTitle) windowTitle.textContent = `krims-code-ide - ${fileName}`;
        
        updateStatusBarInfo(fileName, language);
      }
    } catch (err) {
      console.error("Failed to load file:", filePath, err);
      editorPanel.innerHTML = `<div style="font-size:12px; color:#f48771; padding: 12px;">❌ Failed to load file: ${err.message}</div>`;
    }
  });

  // Bind Ctrl+S save hotkey override
  window.addEventListener("keydown", async (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      if (activeFilePath && editorInstance) {
        await saveFileImmediately();
      }
    }
  });
}

function updateStatusBarInfo(fileName, language) {
  // Update status bar details
  const statusLanguage = document.getElementById("status-language");
  if (statusLanguage) {
    statusLanguage.textContent = `{} ${language.toUpperCase()}`;
  }
}

function triggerAutoSave() {
  const problemsEl = document.getElementById("status-problems-indicator");
  if (problemsEl) {
    problemsEl.innerHTML = '<span style="color: var(--accent-neon);">ⓧ Saving...</span>';
  }

  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    await saveFileImmediately();
  }, 1200); // 1.2s debounce
}

async function saveFileImmediately() {
  if (!activeFilePath || !editorInstance) return;
  try {
    const content = editorInstance.getValue();
    await writeTextFile(activeFilePath, content);
    
    // Reset saving status
    const problemsEl = document.getElementById("status-problems-indicator");
    if (problemsEl) {
      problemsEl.innerHTML = '<span class="problem-success">✓ Saved</span>';
    }
  } catch (err) {
    console.error("Auto save failed:", err);
    const problemsEl = document.getElementById("status-problems-indicator");
    if (problemsEl) {
      problemsEl.innerHTML = '<span class="problem-error">ⓧ Save Failed</span>';
    }
  }
}
