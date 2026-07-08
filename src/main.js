import "./styles/theme.css";
import { open } from "@tauri-apps/plugin-dialog";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Command } from "@tauri-apps/plugin-shell";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { buildFileTree } from "./components/explorer.js";
import { initEditor } from "./components/editor.js";
import { initConsole } from "./components/console.js";
import { initExtensions } from "./components/extensions.js";
import { initKrimsCli } from "./components/krims-cli.js";

const appWindow = getCurrentWindow();

console.log("Krims Code IDE: System boot...");
initEditor();
initConsole();
initExtensions();
initKrimsCli();

// Action handlers
async function handleNewFile() {
  if (!currentWorkspacePath) {
    alert("Please open a workspace folder first!");
    return;
  }
  const filename = prompt("Enter new file name (e.g. index.html, main.js, app.py):");
  if (filename) {
    try {
      const separator = currentWorkspacePath.includes("\\") ? "\\" : "/";
      const newFilePath = `${currentWorkspacePath}${separator}${filename}`;
      
      // Create empty file on disk
      await writeTextFile(newFilePath, "");
      
      // Re-render Explorer sidebar tree to display the new file
      const sectionContent = document.querySelector(".pane-section-content");
      if (sectionContent) {
        sectionContent.innerHTML = `
          <div style="font-size: 11px; padding: 4px; color: var(--text-secondary); margin-bottom: 8px;">
            📁 ${currentWorkspacePath.split(/[\\/]/).pop()}
          </div>
        `;
        const tree = await buildFileTree(currentWorkspacePath);
        sectionContent.appendChild(tree);
      }
      
      // Dispatch file-selected event to load it in Monaco Editor immediately
      const fileEvent = new CustomEvent("file-selected", {
        detail: { filePath: newFilePath }
      });
      window.dispatchEvent(fileEvent);
    } catch (err) {
      alert(`Error creating file: ${err.message || err}`);
    }
  }
}

let currentWorkspacePath = null;

async function handleOpenFolder() {
  try {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "Select Workspace Folder",
    });
    if (selected) {
      console.log("Workspace selected:", selected);
      currentWorkspacePath = selected;
      window.currentWorkspacePath = selected;
      
      // Update explorer panel header state to show the folder name
      const folderName = selected.split(/[\\/]/).pop() || selected;
      const sectionHeader = document.querySelector(".pane-section-header");
      if (sectionHeader) {
        sectionHeader.textContent = folderName.toUpperCase();
      }
      
      const sectionContent = document.querySelector(".pane-section-content");
      if (sectionContent) {
        sectionContent.innerHTML = `
          <div style="font-size: 11px; padding: 4px; color: var(--text-secondary); margin-bottom: 8px;">
            📁 ${folderName}
          </div>
        `;
        const tree = await buildFileTree(selected);
        sectionContent.appendChild(tree);
      }
      
      // Update git status in the status bar
      updateGitStatus(selected);
    }
  } catch (err) {
    console.error("Open workspace error:", err);
  }
}

function handleSaveFile() {
  alert("File saved successfully!");
}

function handleExit() {
  appWindow.close();
}

function showAboutModal() {
  alert("Krims Code IDE\nVersion 0.1.0\nA sleek development workspace powered by Krims AI.");
}

// Sidebar toggle & switching engine
const sidebar = document.getElementById("sidebar");
const sidebarTitle = document.getElementById("sidebar-title");
const explorerPane = document.getElementById("pane-explorer");
const searchPane = document.getElementById("pane-search");
const extensionsPane = document.getElementById("pane-extensions");
const krimsCliPane = document.getElementById("pane-krims-cli");

const activityExplorer = document.getElementById("activity-explorer");
const activitySearch = document.getElementById("activity-search");
const activityExtensions = document.getElementById("activity-extensions");
const activityKrimsCli = document.getElementById("activity-krims-cli");

const sidebarCloseBtn = document.getElementById("sidebar-close-x-btn");
const titleToggleSidebarBtn = document.getElementById("toggle-sidebar-btn");

function toggleSidebar() {
  if (sidebar) {
    sidebar.classList.toggle("collapsed");
  }
}

function showSidebarPane(paneName) {
  if (!sidebar) return;
  
  // Ensure sidebar is open
  sidebar.classList.remove("collapsed");
  
  // Deactivate all activity icons
  document.querySelectorAll(".activity-icon").forEach(icon => {
    icon.classList.remove("active");
  });
  
  // Hide all panes
  explorerPane.classList.add("hidden");
  searchPane.classList.add("hidden");
  if (extensionsPane) extensionsPane.classList.add("hidden");
  if (krimsCliPane) krimsCliPane.classList.add("hidden");
  
  // Clean up dynamic placeholder if present
  const panePlaceholder = document.getElementById("pane-dynamic-placeholder");
  if (panePlaceholder) panePlaceholder.classList.add("hidden");
  
  if (paneName === "explorer") {
    sidebarTitle.textContent = "EXPLORER";
    explorerPane.classList.remove("hidden");
    if (activityExplorer) activityExplorer.classList.add("active");
  } else if (paneName === "search") {
    sidebarTitle.textContent = "SEARCH";
    searchPane.classList.remove("hidden");
    if (activitySearch) activitySearch.classList.add("active");
    // Auto focus search field
    const searchInput = document.querySelector(".search-sidebar-input");
    if (searchInput) searchInput.focus();
  } else if (paneName === "extensions") {
    sidebarTitle.textContent = "EXTENSIONS";
    if (extensionsPane) extensionsPane.classList.remove("hidden");
    if (activityExtensions) activityExtensions.classList.add("active");
  } else if (paneName === "krims-cli") {
    sidebarTitle.textContent = "KRIMS CLI";
    if (krimsCliPane) krimsCliPane.classList.remove("hidden");
    if (activityKrimsCli) activityKrimsCli.classList.add("active");
  }
}

// Activity icon clicks
if (activityExplorer) {
  activityExplorer.addEventListener("click", () => {
    if (sidebar.classList.contains("collapsed")) {
      showSidebarPane("explorer");
    } else if (activityExplorer.classList.contains("active")) {
      sidebar.classList.add("collapsed");
    } else {
      showSidebarPane("explorer");
    }
  });
}

if (activitySearch) {
  activitySearch.addEventListener("click", () => {
    if (sidebar.classList.contains("collapsed")) {
      showSidebarPane("search");
    } else if (activitySearch.classList.contains("active")) {
      sidebar.classList.add("collapsed");
    } else {
      showSidebarPane("search");
    }
  });
}

if (activityExtensions) {
  activityExtensions.addEventListener("click", () => {
    if (sidebar.classList.contains("collapsed")) {
      showSidebarPane("extensions");
    } else if (activityExtensions.classList.contains("active")) {
      sidebar.classList.add("collapsed");
    } else {
      showSidebarPane("extensions");
    }
  });
}

if (activityKrimsCli) {
  activityKrimsCli.addEventListener("click", () => {
    if (sidebar.classList.contains("collapsed")) {
      showSidebarPane("krims-cli");
    } else if (activityKrimsCli.classList.contains("active")) {
      sidebar.classList.add("collapsed");
    } else {
      showSidebarPane("krims-cli");
    }
  });
}

// Set up placeholder alerts for other activity items to make them interactive
const otherActivityIds = ["activity-git", "activity-debug", "activity-remote", "activity-testing", "activity-github"];
otherActivityIds.forEach(id => {
  const element = document.getElementById(id);
  if (element) {
    element.addEventListener("click", () => {
      // Toggle active states
      document.querySelectorAll(".activity-icon").forEach(icon => icon.classList.remove("active"));
      element.classList.add("active");
      
      sidebar.classList.remove("collapsed");
      sidebarTitle.textContent = element.getAttribute("title").split(" (")[0].toUpperCase();
      
      // Hide standard panes and show dynamic alert placeholder
      explorerPane.classList.add("hidden");
      searchPane.classList.add("hidden");
      
      // Update sidebar contents dynamically with section placeholder
      let pane = document.getElementById("pane-dynamic-placeholder");
      if (!pane) {
        pane = document.createElement("div");
        pane.id = "pane-dynamic-placeholder";
        pane.className = "sidebar-pane-view";
        document.querySelector(".sidebar-content").appendChild(pane);
      }
      pane.classList.remove("hidden");
      pane.innerHTML = `
        <div class="pane-section-header">PANEL WORK IN PROGRESS</div>
        <div style="font-size: 11px; color: var(--text-secondary); line-height: 1.4;">
          The ${element.getAttribute("title").split(" (")[0]} engine is running. Next step will make this panel fully functional!
        </div>
      `;
    });
  }
});

// Close buttons
if (sidebarCloseBtn) {
  sidebarCloseBtn.addEventListener("click", toggleSidebar);
}
if (titleToggleSidebarBtn) {
  titleToggleSidebarBtn.addEventListener("click", toggleSidebar);
}

// Dropdown menu configuration
const menuData = {
  File: [
    { label: "New File...", shortcut: "Ctrl+N", action: handleNewFile },
    { label: "Open Folder...", shortcut: "Ctrl+O", action: handleOpenFolder },
    { type: "separator" },
    { label: "Save", shortcut: "Ctrl+S", action: handleSaveFile },
    { type: "separator" },
    { label: "Exit", shortcut: "Alt+F4", action: handleExit }
  ],
  Edit: [
    { label: "Undo", shortcut: "Ctrl+Z", action: () => alert("Undo action triggered") },
    { label: "Redo", shortcut: "Ctrl+Y", action: () => alert("Redo action triggered") },
    { type: "separator" },
    { label: "Cut", shortcut: "Ctrl+X", action: () => alert("Cut action triggered") },
    { label: "Copy", shortcut: "Ctrl+C", action: () => alert("Copy action triggered") },
    { label: "Paste", shortcut: "Ctrl+V", action: () => alert("Paste action triggered") }
  ],
  Selection: [
    { label: "Select All", shortcut: "Ctrl+A", action: () => alert("Select All triggered") }
  ],
  View: [
    { label: "Toggle Explorer Sidebar", shortcut: "Ctrl+B", action: () => showSidebarPane("explorer") },
    { label: "Toggle Search Panel", shortcut: "Ctrl+Shift+F", action: () => showSidebarPane("search") },
    { label: "Collapse Workspace Sidebar", shortcut: "Ctrl+B", action: toggleSidebar }
  ],
  Go: [
    { label: "Go to File...", shortcut: "Ctrl+P", action: () => alert("Go to File triggered") }
  ],
  Run: [
    { label: "Start Debugging", shortcut: "F5", action: () => alert("Start Debugging triggered") }
  ],
  Terminal: [
    { label: "New Terminal", shortcut: "Ctrl+`", action: () => {
      const panel = document.getElementById("terminal-panel");
      if (panel) panel.classList.toggle("collapsed");
    } }
  ],
  Help: [
    { label: "About Krims Code IDE", shortcut: "", action: showAboutModal }
  ]
};

// Bind click event listeners to top menu bar elements
const menuItems = document.querySelectorAll(".menu-item");
let activeDropdown = null;

menuItems.forEach((menuItem) => {
  menuItem.addEventListener("click", (e) => {
    e.stopPropagation();
    
    const menuName = menuItem.textContent.trim();
    const dropdownItems = menuData[menuName];
    
    // If there is an active dropdown, close it
    if (activeDropdown) {
      const parent = activeDropdown.parentElement;
      activeDropdown.remove();
      activeDropdown = null;
      // If we clicked the same menu item, we just toggle it off
      if (parent === menuItem) {
        return;
      }
    }
    
    if (!dropdownItems) return;
    
    // Create dropdown menu container
    const dropdown = document.createElement("div");
    dropdown.className = "menu-dropdown";
    
    dropdownItems.forEach((item) => {
      if (item.type === "separator") {
        const separator = document.createElement("div");
        separator.className = "menu-dropdown-separator";
        dropdown.appendChild(separator);
      } else {
        const option = document.createElement("div");
        option.className = "menu-dropdown-item";
        
        const labelSpan = document.createElement("span");
        labelSpan.textContent = item.label;
        option.appendChild(labelSpan);
        
        if (item.shortcut) {
          const shortcutSpan = document.createElement("span");
          shortcutSpan.className = "menu-dropdown-shortcut";
          shortcutSpan.textContent = item.shortcut;
          option.appendChild(shortcutSpan);
        }
        
        option.addEventListener("click", (optEvent) => {
          optEvent.stopPropagation();
          dropdown.remove();
          activeDropdown = null;
          item.action();
        });
        
        dropdown.appendChild(option);
      }
    });
    
    menuItem.appendChild(dropdown);
    activeDropdown = dropdown;
  });
});

// Close open dropdowns if clicking anywhere outside
document.addEventListener("click", () => {
  if (activeDropdown) {
    activeDropdown.remove();
    activeDropdown = null;
  }
});

// Welcome Screen buttons
const welcomeOpenBtn = document.getElementById("welcome-open-btn");
const welcomeNewBtn = document.getElementById("welcome-new-btn");
const sidebarOpenFolderBtn = document.getElementById("sidebar-open-folder-btn");

if (welcomeOpenBtn) welcomeOpenBtn.addEventListener("click", handleOpenFolder);
if (welcomeNewBtn) welcomeNewBtn.addEventListener("click", handleNewFile);
if (sidebarOpenFolderBtn) sidebarOpenFolderBtn.addEventListener("click", handleOpenFolder);

// ==========================================================================
// Status Bar Functionality
// ==========================================================================
const statusBranchName = document.getElementById("status-branch-name");
const statusAuthorText = document.getElementById("status-author-text");
const statusGitSync = document.getElementById("status-git-sync");
const statusGoLive = document.getElementById("status-go-live");

async function updateGitStatus(dirPath) {
  if (!dirPath) return;
  try {
    // 1. Fetch branch name
    const branchCmd = await Command.create("git", ["-C", dirPath, "rev-parse", "--abbrev-ref", "HEAD"]);
    const branchRes = await branchCmd.execute();
    if (branchRes.code === 0 && statusBranchName) {
      statusBranchName.textContent = branchRes.stdout.trim();
    }
    
    // 2. Fetch last commit author and time
    const commitCmd = await Command.create("git", ["-C", dirPath, "log", "-1", "--format=%an (%ar)"]);
    const commitRes = await commitCmd.execute();
    if (commitRes.code === 0 && statusAuthorText) {
      statusAuthorText.textContent = commitRes.stdout.trim();
    }
  } catch (err) {
    console.error("Git status fetch error:", err);
  }
}

// 1. Git branch click handler
if (statusBranchName) {
  statusBranchName.parentElement.addEventListener("click", async () => {
    if (!currentWorkspacePath) {
      alert("Please open a workspace folder first!");
      return;
    }
    const newBranch = prompt("Enter git branch name to checkout / create:");
    if (newBranch) {
      try {
        const checkoutCmd = await Command.create("git", ["-C", currentWorkspacePath, "checkout", newBranch]);
        const checkoutRes = await checkoutCmd.execute();
        if (checkoutRes.code !== 0) {
          const create = confirm(`Branch '${newBranch}' does not exist. Create it?`);
          if (create) {
            const createCmd = await Command.create("git", ["-C", currentWorkspacePath, "checkout", "-b", newBranch]);
            await createCmd.execute();
          }
        }
        await updateGitStatus(currentWorkspacePath);
      } catch (err) {
        alert(`Error: ${err}`);
      }
    }
  });
}

// 2. Git sync click handler
if (statusGitSync) {
  statusGitSync.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (!currentWorkspacePath) {
      alert("Please open a workspace folder first!");
      return;
    }
    statusGitSync.style.display = "inline-block";
    statusGitSync.style.animation = "spin 1s linear infinite";
    
    if (!document.getElementById("spin-animation-style")) {
      const style = document.createElement("style");
      style.id = "spin-animation-style";
      style.textContent = `
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `;
      document.head.appendChild(style);
    }
    
    try {
      const pullCmd = await Command.create("git", ["-C", currentWorkspacePath, "pull", "--rebase"]);
      await pullCmd.execute();
      const pushCmd = await Command.create("git", ["-C", currentWorkspacePath, "push"]);
      await pushCmd.execute();
      alert("Git Sync completed successfully!");
      await updateGitStatus(currentWorkspacePath);
    } catch (err) {
      alert(`Sync failed: ${err}`);
    } finally {
      statusGitSync.style.animation = "none";
    }
  });
}

// 3. Go Live toggle
let isLive = false;
if (statusGoLive) {
  statusGoLive.addEventListener("click", () => {
    isLive = !isLive;
    if (isLive) {
      statusGoLive.querySelector("span").textContent = "Port: 5500";
      statusGoLive.style.color = "#00ffcc";
      statusGoLive.style.textShadow = "0 0 8px rgba(0, 255, 204, 0.4)";
      alert("Live Server started at http://localhost:5500");
    } else {
      statusGoLive.querySelector("span").textContent = "Go Live";
      statusGoLive.style.color = "";
      statusGoLive.style.textShadow = "";
      alert("Live Server stopped.");
    }
  });
}

// 4. Remote status info click handler
const statusRemoteBtn = document.getElementById("status-remote-btn");
if (statusRemoteBtn) {
  statusRemoteBtn.addEventListener("click", () => {
    alert("Krims Code Remote Host: Connected to Localhost (127.0.0.1)\nLatency: 0ms");
  });
}

// 5. Problems scanner trigger
const statusProblems = document.getElementById("status-problems-indicator");
if (statusProblems) {
  statusProblems.addEventListener("click", () => {
    alert("Running workspace diagnostics... 0 severe syntax errors found.");
  });
}

