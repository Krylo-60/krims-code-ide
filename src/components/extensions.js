export function initExtensions() {
  const container = document.getElementById("extensions-list");
  if (!container) return;

  const extensions = [
    {
      id: "copilot",
      name: "Krims Code Copilot",
      desc: "Autoclose tags, autocomplete suggestions, and AI assist code prompts.",
      version: "v1.2.5",
      author: "Krims AI",
      installed: true
    },
    {
      id: "cyber-red",
      name: "Cyberpunk Red Theme",
      desc: "Vibrant neon-red aesthetics for the Krims Code workbench.",
      version: "v0.8.0",
      author: "Vektor Design",
      installed: false
    },
    {
      id: "rojo-sync",
      name: "Rojo Studio Sync",
      desc: "Synchronize files recursively to Roblox Studio in real-time.",
      version: "v2.1.0",
      author: "Roblox Devs",
      installed: false
    },
    {
      id: "gitlens",
      name: "GitLens Console",
      desc: "Visualize git history, author blames, and commit details inline.",
      version: "v1.1.2",
      author: "GitKraken",
      installed: false
    }
  ];

  function render() {
    container.innerHTML = "";
    extensions.forEach(ext => {
      const card = document.createElement("div");
      card.className = "extension-card";

      card.innerHTML = `
        <div class="extension-title-row">
          <span class="extension-name">${ext.name}</span>
          <span class="extension-version">${ext.version}</span>
        </div>
        <div class="extension-desc">${ext.desc}</div>
        <div class="extension-footer">
          <span class="extension-author">by ${ext.author}</span>
          <button class="extension-btn ${ext.installed ? 'installed' : ''}" id="btn-${ext.id}">
            ${ext.installed ? '✓ Active' : 'Install'}
          </button>
        </div>
      `;

      container.appendChild(card);

      const btn = card.querySelector(`#btn-${ext.id}`);
      if (btn && !ext.installed) {
        btn.addEventListener("click", () => {
          btn.textContent = "Installing...";
          btn.style.opacity = "0.7";
          setTimeout(() => {
            ext.installed = true;
            render();
            // Cyberpunk Red Theme live style activation
            if (ext.id === "cyber-red") {
              document.documentElement.style.setProperty("--accent-color", "#ff2a5f");
              document.documentElement.style.setProperty("--accent-neon", "#ff2a5f");
              document.documentElement.style.setProperty("--accent-neon-dim", "rgba(255, 42, 95, 0.15)");
            }
          }, 1500);
        });
      }
    });
  }

  render();
}
