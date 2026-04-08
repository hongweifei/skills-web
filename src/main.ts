import { invoke } from "@tauri-apps/api/core";

interface Skill {
  name: string;
  installs: string;
  url: string;
  path?: string;
}

interface CommandResult {
  success: boolean;
  message: string;
}

let searchInput: HTMLInputElement;
let searchBoxEl: HTMLElement;
let resultsEl: HTMLElement;
let loadingEl: HTMLElement;
let emptyEl: HTMLElement;
let errorEl: HTMLElement;
let terminalEl: HTMLElement;
let viewTitleEl: HTMLElement;

let currentView = "explore";
let searchTimeout: number | null = null;
let currentSearchId = 0;

function debounce(fn: (query: string) => void, delay: number): (query: string) => void {
  return (query: string) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    searchTimeout = window.setTimeout(() => fn(query), delay);
  };
}

async function performSearch(query: string, searchId: number) {
  if (query.length === 0) {
    hideLoading();
    resultsEl.innerHTML = "";
    emptyEl.classList.add("hidden");
    return;
  }

  showLoading();

  try {
    const skills: Skill[] = await invoke("find_skills", { query });
    
    if (searchId !== currentSearchId) return;
    
    hideLoading();
    renderSkills(skills);
  } catch (e) {
    if (searchId !== currentSearchId) return;
    hideLoading();
    showError(String(e));
    resultsEl.innerHTML = "";
  }
}

async function loadInstalled() {
  const viewId = currentSearchId;
  showLoading();
  hideError();
  hideTerminal();

  try {
    const skills: Skill[] = await invoke("list_installed");
    if (viewId !== currentSearchId) return;
    hideLoading();
    renderInstalled(skills);
  } catch (e) {
    if (viewId !== currentSearchId) return;
    hideLoading();
    showError(String(e));
    resultsEl.innerHTML = "";
  }
}

const debouncedSearch = debounce((query: string) => {
  currentSearchId++;
  performSearch(query, currentSearchId);
}, 300);

function handleSearchInput() {
  const query = searchInput.value.trim();
  hideError();
  hideTerminal();
  debouncedSearch(query);
}

function renderSkills(skills: Skill[]) {
  if (skills.length === 0) {
    emptyEl.classList.remove("hidden");
    resultsEl.innerHTML = "";
    return;
  }

  emptyEl.classList.add("hidden");
  
  resultsEl.innerHTML = skills.map((skill, index) => {
    const [owner, repoName] = skill.name.includes("/") 
      ? skill.name.split("/") 
      : ["", skill.name];
    
    return `
      <div class="result-item" data-name="${escapeHtml(skill.name)}">
        <div class="result-header">
          <div class="result-rank">${index + 1}</div>
          <div class="result-info">
            <div class="result-name">${escapeHtml(repoName)}</div>
            ${owner ? `<div class="result-owner">${escapeHtml(owner)}</div>` : ""}
          </div>
          <div class="result-meta">
            <span class="result-installs">${formatInstalls(skill.installs)}</span>
          </div>
          <div class="result-actions">
            <button class="btn-install" data-skill="${escapeHtml(skill.name)}">Install</button>
            <button class="btn-expand" data-name="${escapeHtml(skill.name)}" data-url="${escapeHtml(skill.url)}">▶</button>
          </div>
        </div>
        <div class="result-details" id="details-${escapeHtml(skill.name).replace(/[^a-zA-Z0-9]/g, "")}">
          <div class="result-details-content">
            <p><strong>Full name:</strong> ${escapeHtml(skill.name)}</p>
            ${skill.url ? `<p><strong>URL:</strong> <a href="${escapeHtml(skill.url)}" target="_blank">${escapeHtml(skill.url)}</a></p>` : ""}
            <p style="margin-top: 8px;"><code>npx skills add -g ${escapeHtml(skill.name)}</code></p>
          </div>
        </div>
      </div>
    `;
  }).join("");

  attachEventHandlers();
}

function renderInstalled(skills: Skill[]) {
  if (skills.length === 0) {
    emptyEl.classList.remove("hidden");
    emptyEl.querySelector("p")!.textContent = "No skills installed yet";
    resultsEl.innerHTML = "";
    return;
  }

  emptyEl.classList.add("hidden");
  
  resultsEl.innerHTML = skills.map((skill, index) => {
    const [owner, repoName] = skill.name.includes("/") 
      ? skill.name.split("/") 
      : ["", skill.name];
    
    return `
      <div class="result-item" data-name="${escapeHtml(skill.name)}">
        <div class="result-header">
          <div class="result-rank">${index + 1}</div>
          <div class="result-info">
            <div class="result-name">${escapeHtml(repoName)}</div>
            ${owner ? `<div class="result-owner">${escapeHtml(owner)}</div>` : ""}
            ${skill.path ? `<div class="result-path">${escapeHtml(skill.path)}</div>` : ""}
          </div>
          <div class="result-meta">
            <span class="result-status installed">Installed</span>
          </div>
          <div class="result-actions">
            <button class="btn-uninstall" data-skill="${escapeHtml(skill.name)}">Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  attachEventHandlers();
}

function attachEventHandlers() {
  resultsEl.querySelectorAll(".btn-install").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const skillName = (btn as HTMLElement).getAttribute("data-skill")!;
      handleInstall(skillName);
    });
  });

  resultsEl.querySelectorAll(".btn-expand").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const name = (btn as HTMLElement).getAttribute("data-name")!.replace(/[^a-zA-Z0-9]/g, "");
      const details = document.getElementById(`details-${name}`);
      const isExpanded = details?.classList.contains("expanded");
      
      document.querySelectorAll(".result-details").forEach((d) => d.classList.remove("expanded"));
      document.querySelectorAll(".btn-expand").forEach((b) => b.textContent = "▶");
      
      if (!isExpanded) {
        details?.classList.add("expanded");
        btn.textContent = "▼";
      }
    });
  });

  resultsEl.querySelectorAll(".btn-uninstall").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const skillName = (btn as HTMLButtonElement).getAttribute("data-skill")!;
      if (confirm(`Are you sure you want to remove "${skillName}"?`)) {
        handleUninstall(skillName, btn as HTMLButtonElement);
      }
    });
  });

  resultsEl.querySelectorAll(".result-header").forEach((header) => {
    header.addEventListener("click", () => {
      const item = header.parentElement;
      const btn = item?.querySelector(".btn-expand") as HTMLElement;
      if (btn && !btn.classList.contains("btn-install") && !btn.classList.contains("btn-uninstall")) {
        btn.click();
      }
    });
  });
}

function formatInstalls(installs: string): string {
  const num = parseFloat(installs);
  if (installs.includes("K")) return `${num}K`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return installs;
}

async function handleInstall(skillName: string) {
  showTerminal(`Installing ${skillName}...`);
  try {
    const result: CommandResult = await invoke("add_skill", { skillName });
    showTerminal(result.message);
    if (!result.success) {
      showError(result.message);
    } else {
      setTimeout(() => {
        if (currentView === "installed") {
          loadInstalled();
        }
      }, 500);
    }
  } catch (e) {
    showError(String(e));
  }
}

async function handleUninstall(skillName: string, btn: HTMLButtonElement) {
  btn.disabled = true;
  btn.classList.add("loading");
  btn.textContent = "...";
  showTerminal(`Removing ${skillName}...`);
  try {
    const result: CommandResult = await invoke("uninstall_skill", { skillName });
    showTerminal(result.message);
    if (!result.success) {
      showError(result.message);
      btn.disabled = false;
      btn.classList.remove("loading");
      btn.textContent = "Remove";
    }
    setTimeout(() => {
      loadInstalled();
    }, 500);
  } catch (e) {
    showError(String(e));
    btn.disabled = false;
    btn.classList.remove("loading");
    btn.textContent = "Remove";
  }
}

async function handleCheck() {
  showTerminal("Checking for updates...");
  try {
    const result: CommandResult = await invoke("check_skills");
    showTerminal(result.message);
    if (!result.success) showError(result.message);
  } catch (e) {
    showError(String(e));
  }
}

async function handleUpdate() {
  showTerminal("Updating all skills...");
  try {
    const result: CommandResult = await invoke("update_skills");
    showTerminal(result.message);
    if (!result.success) showError(result.message);
  } catch (e) {
    showError(String(e));
  }
}

function switchView(view: string) {
  currentView = view;
  currentSearchId++;
  hideError();
  hideTerminal();
  hideLoading();
  resultsEl.innerHTML = "";
  
  document.querySelectorAll(".nav-item").forEach((nav) => {
    nav.classList.toggle("active", nav.getAttribute("data-view") === view);
  });

  if (view === "explore") {
    viewTitleEl.textContent = "Explore";
    searchInput.placeholder = "Search skills...";
    searchInput.disabled = false;
    searchBoxEl.classList.remove("hidden");
    const query = searchInput.value.trim();
    if (query) {
      debouncedSearch(query);
    } else {
      resultsEl.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.querySelector("p")!.textContent = "Search for skills to discover the ecosystem";
    }
  } else {
    viewTitleEl.textContent = "Installed";
    searchInput.value = "";
    searchInput.disabled = true;
    searchBoxEl.classList.add("hidden");
    loadInstalled();
  }
}

function showTerminal(message: string) {
  terminalEl.textContent = message;
  terminalEl.classList.remove("hidden");
}

function hideTerminal() {
  terminalEl.classList.add("hidden");
}

function showLoading() {
  loadingEl.classList.remove("hidden");
  emptyEl.classList.add("hidden");
  resultsEl.innerHTML = "";
}

function hideLoading() {
  loadingEl.classList.add("hidden");
}

function showError(msg: string) {
  errorEl.querySelector("p")!.textContent = msg;
  errorEl.classList.remove("hidden");
}

function hideError() {
  errorEl.classList.add("hidden");
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function init() {
  searchInput = document.querySelector("#search-input")!;
  searchBoxEl = document.querySelector("#search-box")!;
  resultsEl = document.querySelector("#results")!;
  loadingEl = document.querySelector("#loading")!;
  emptyEl = document.querySelector("#empty-state")!;
  errorEl = document.querySelector("#error-state")!;
  terminalEl = document.querySelector("#terminal")!;
  viewTitleEl = document.querySelector("#view-title")!;

  searchInput.addEventListener("input", handleSearchInput);

  document.querySelectorAll(".nav-item").forEach((nav) => {
    nav.addEventListener("click", () => {
      const view = nav.getAttribute("data-view")!;
      switchView(view);
    });
  });

  document.querySelector("#check-btn")?.addEventListener("click", handleCheck);
  document.querySelector("#update-btn")?.addEventListener("click", handleUpdate);
  document.querySelector("#refresh-btn")?.addEventListener("click", () => {
    if (currentView === "installed") {
      loadInstalled();
    } else {
      const query = searchInput.value.trim();
      if (query) {
        currentSearchId++;
        performSearch(query, currentSearchId);
      }
    }
  });
}

window.addEventListener("DOMContentLoaded", init);
