import { readDir } from "@tauri-apps/plugin-fs";

export async function buildFileTree(dirPath) {
  try {
    const entries = await readDir(dirPath);
    
    // Sort directories first, then files alphabetically
    entries.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });

    const listContainer = document.createElement("div");
    listContainer.className = "tree-list";
    listContainer.style.paddingLeft = "4px";

    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue; // Hide dotfiles / git metadata

      const itemEl = document.createElement("div");
      itemEl.className = "tree-item";
      itemEl.style.padding = "3px 6px";
      itemEl.style.borderRadius = "3px";
      itemEl.style.margin = "2px 0";
      itemEl.style.fontSize = "11px";
      itemEl.style.cursor = "pointer";
      itemEl.style.display = "flex";
      itemEl.style.alignItems = "center";
      itemEl.style.gap = "6px";
      itemEl.style.color = "var(--text-primary)";
      itemEl.style.transition = "background-color 0.1s ease";

      itemEl.addEventListener("mouseenter", () => {
        itemEl.style.backgroundColor = "rgba(255, 255, 255, 0.03)";
      });
      itemEl.addEventListener("mouseleave", () => {
        if (itemEl.dataset.selected !== "true") {
          itemEl.style.backgroundColor = "";
        }
      });

      const separator = dirPath.includes("\\") ? "\\" : "/";
      const fullPath = `${dirPath}${separator}${entry.name}`;

      if (entry.isDirectory) {
        const iconSpan = document.createElement("span");
        iconSpan.textContent = "📁";
        itemEl.appendChild(iconSpan);

        const nameSpan = document.createElement("span");
        nameSpan.textContent = entry.name;
        nameSpan.style.fontWeight = "600";
        itemEl.appendChild(nameSpan);

        // Collapsible subfolder container node
        const subfolderContainer = document.createElement("div");
        subfolderContainer.className = "subfolder-container";
        subfolderContainer.style.display = "none";
        subfolderContainer.style.paddingLeft = "8px";
        subfolderContainer.style.borderLeft = "1px solid #1a1a1a";
        subfolderContainer.style.marginLeft = "12px";

        itemEl.addEventListener("click", async (e) => {
          e.stopPropagation();
          const isCollapsed = subfolderContainer.style.display === "none";
          if (isCollapsed) {
            subfolderContainer.style.display = "block";
            iconSpan.textContent = "📂";
            if (subfolderContainer.children.length === 0) {
              subfolderContainer.innerHTML = '<div style="font-size:10px; color:var(--text-muted); padding:4px;">Loading...</div>';
              const subtree = await buildFileTree(fullPath);
              subfolderContainer.innerHTML = "";
              subfolderContainer.appendChild(subtree);
            }
          } else {
            subfolderContainer.style.display = "none";
            iconSpan.textContent = "📁";
          }
        });

        const wrapper = document.createElement("div");
        wrapper.appendChild(itemEl);
        wrapper.appendChild(subfolderContainer);
        listContainer.appendChild(wrapper);
      } else {
        const iconSpan = document.createElement("span");
        let icon = "📄";
        const lowerName = entry.name.toLowerCase();
        if (lowerName.endsWith(".json")) icon = "⚙️";
        else if (lowerName.endsWith(".js") || lowerName.endsWith(".ts")) icon = "📜";
        else if (lowerName.endsWith(".html")) icon = "🌐";
        else if (lowerName.endsWith(".css")) icon = "🎨";
        else if (lowerName.endsWith(".py")) icon = "🐍";
        else if (lowerName.endsWith(".rs")) icon = "🦀";
        else if (lowerName.endsWith(".md")) icon = "📝";
        
        iconSpan.textContent = icon;
        itemEl.appendChild(iconSpan);

        const nameSpan = document.createElement("span");
        nameSpan.textContent = entry.name;
        itemEl.appendChild(nameSpan);

        itemEl.addEventListener("click", (e) => {
          e.stopPropagation();
          
          // Emit global file selection event
          const fileEvent = new CustomEvent("file-selected", {
            detail: { filePath: fullPath }
          });
          window.dispatchEvent(fileEvent);

          // Highlight selection
          document.querySelectorAll(".tree-item").forEach(item => {
            item.style.backgroundColor = "";
            item.style.color = "var(--text-primary)";
            item.dataset.selected = "false";
          });
          itemEl.style.backgroundColor = "var(--accent-neon-dim)";
          itemEl.style.color = "#ffffff";
          itemEl.dataset.selected = "true";
        });

        listContainer.appendChild(itemEl);
      }
    }

    return listContainer;
  } catch (err) {
    console.error("Failed to build file tree for path:", dirPath, err);
    const errorEl = document.createElement("div");
    errorEl.style.color = "#f48771";
    errorEl.style.fontSize = "10px";
    errorEl.style.padding = "4px";
    errorEl.textContent = `Error loading directory`;
    return errorEl;
  }
}
