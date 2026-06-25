import type { Settings } from "../types/settings";
import type { Task } from "../types/task";
import type { Tag } from "../types/tag";
import { getState, setState } from "./store";
import { saveTasks, saveTags } from "./storage";
import { SETTINGS_STORAGE_KEY, ONBOARDING_KEY } from "./constants";
import { render, updateSidebarTags } from "./task";
import { escapeHtml } from "./utils";
import { scheduleBackup, updateBackupUI, renderBackupBrowser, restoreLatest, deleteAllBackups, createBackupSync } from "./backups";

// ─── Load / Save ───

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { theme: "system", defaultView: "all", defaultSort: "newest" };
    const parsed = JSON.parse(raw);
    return {
      theme: ["system", "light", "dark"].includes(parsed.theme) ? parsed.theme : "system",
      defaultView: ["all", "today", "upcoming", "active"].includes(parsed.defaultView) ? parsed.defaultView : "all",
      defaultSort: ["newest", "oldest", "priority", "due-date"].includes(parsed.defaultSort) ? parsed.defaultSort : "newest",
    };
  } catch {
    return { theme: "system", defaultView: "all", defaultSort: "newest" };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    scheduleBackup();
  } catch { /* quota exceeded — silently ignore */ }
}

// ─── Theme ───

export function applyTheme(theme: Settings["theme"]): void {
  const root = document.documentElement;
  if (theme === "dark") {
    root.dataset.theme = "dark";
  } else if (theme === "light") {
    root.dataset.theme = "light";
  } else {
    // system
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = prefersDark ? "dark" : "light";
  }
}

// ─── Settings Modal ───

let settingsOpener: HTMLElement | null = null;

export function openSettings(): void {
  const overlay = document.getElementById("settings-overlay");
  if (!overlay) return;
  if (!overlay.classList.contains("hidden")) return;

  settingsOpener = document.activeElement as HTMLElement;
  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");

  const saved = loadSettings();
  setRadio("settings-theme", saved.theme);
  setRadio("settings-default-view", saved.defaultView);
  setRadio("settings-default-sort", saved.defaultSort);

  updateBackupUI();

  requestAnimationFrame(() => {
    const firstFocusable = overlay.querySelector<HTMLElement>(
      'button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    firstFocusable?.focus();
  });
}

export function closeSettings(): void {
  const overlay = document.getElementById("settings-overlay");
  if (!overlay) return;
  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
  settingsOpener?.focus();
  settingsOpener = null;
}

function setRadio(name: string, value: string): void {
  document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((el) => {
    el.checked = el.value === value;
  });
}

function getRadio(name: string): string | null {
  const checked = document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
  return checked ? checked.value : null;
}

// ─── Settings change handlers ───

function handleThemeChange(theme: string): void {
  const settings = loadSettings();
  settings.theme = theme as Settings["theme"];
  saveSettings(settings);
  applyTheme(settings.theme);
}

function handleDefaultViewChange(view: string): void {
  const settings = loadSettings();
  settings.defaultView = view as Settings["defaultView"];
  saveSettings(settings);
}

function handleDefaultSortChange(sort: string): void {
  const settings = loadSettings();
  settings.defaultSort = sort as Settings["defaultSort"];
  saveSettings(settings);
}

// ─── Export ───

function exportData(): void {
  const { tasks, tags } = getState();
  const settings = loadSettings();

  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    tags,
    settings,
  };

  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `todo-backup-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Data exported successfully.", "OK", () => {});
  } catch (err) {
    showToast("Export failed: " + (err instanceof Error ? err.message : "Unknown error"), "OK", () => {});
  }
}

// ─── Import ───

function importData(): void {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.style.display = "none";
  document.body.appendChild(input);

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) { document.body.removeChild(input); return; }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e?.target?.result as string;
      document.body.removeChild(input);
      if (!text) {
        showToast("Could not read file.", "OK", () => {});
        return;
      }

      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        showToast("Invalid JSON file. Please check the file and try again.", "OK", () => {});
        return;
      }

      // Validate schema
      if (!data || typeof data !== "object") {
        showToast("Invalid format: expected a JSON object.", "OK", () => {});
        return;
      }

      if (!Array.isArray(data.tasks)) {
        showToast("Invalid format: missing or invalid 'tasks' array.", "OK", () => {});
        return;
      }

      if (!Array.isArray(data.tags)) {
        showToast("Invalid format: missing or invalid 'tags' array.", "OK", () => {});
        return;
      }

      if (!data.settings || typeof data.settings !== "object") {
        showToast("Invalid format: missing or invalid 'settings' object.", "OK", () => {});
        return;
      }

      // Confirm
      showConfirmDialog(
        "Import Data",
        `This will replace all ${data.tasks.length} tasks and ${data.tags.length} tags with the imported data. Continue?`,
        () => {
          doImport(data.tasks, data.tags, data.settings);
        }
      );
    };

    reader.onerror = () => {
      document.body.removeChild(input);
      showToast("Error reading file.", "OK", () => {});
    };

    reader.readAsText(file);
  });

  input.click();
}

function doImport(tasks: Task[], tags: Tag[], settings: any): void {
  const sanitizedSettings: Settings = {
    theme: ["system", "light", "dark"].includes(settings?.theme) ? settings.theme : "system",
    defaultView: ["all", "today", "upcoming", "active"].includes(settings?.defaultView) ? settings.defaultView : "all",
    defaultSort: ["newest", "oldest", "priority", "due-date"].includes(settings?.defaultSort) ? settings.defaultSort : "newest",
  };

  setState({ tasks, tags });
  saveTasks(tasks);
  saveTags(tags);
  saveSettings(sanitizedSettings);
  applyTheme(sanitizedSettings.theme);
  closeSettings();
  render();
  updateSidebarTags();
  showToast(`Imported ${tasks.length} tasks and ${tags.length} tags.`, "OK", () => {});
}

// ─── Clear All ───

function clearAllData(): void {
  showConfirmDialog(
    "Clear All Data",
    "This will permanently delete all tasks, tags, and settings. This action cannot be undone. Continue?",
    () => {
      doClearAll();
    }
  );
}

function doClearAll(): void {
  createBackupSync();
  const backupData = localStorage.getItem("todo-app-backups");
  localStorage.clear();
  if (backupData) {
    try { localStorage.setItem("todo-app-backups", backupData); } catch { /* ignore */ }
  }
  setState({
    tasks: [],
    tags: [],
    collapsedParentIds: [],
    currentFilter: "all",
    currentCategory: "all",
    currentSort: "newest",
    searchQuery: "",
    activeTagId: null,
  });

  // Reset onboarding so welcome panel shows on next load
  localStorage.removeItem(ONBOARDING_KEY);

  closeSettings();
  render();
  updateSidebarTags();
  showToast("All data cleared. The app has been reset.", "OK", () => {});

  // Reload to show onboarding
  setTimeout(() => location.reload(), 1500);
}

// ─── Confirm Dialog ───

function showConfirmDialog(title: string, message: string, onConfirm: () => void): void {
  const existing = document.getElementById("confirm-dialog-overlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "confirm-dialog-overlay";
  overlay.className = "fixed inset-0 z-[300] flex items-center justify-center bg-ink/30 backdrop-blur-sm";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", title);

  overlay.innerHTML = `
    <div class="mx-4 w-80 rounded-lg bg-canvas p-6 shadow-xl" style="animation: slide-up 0.2s ease-out both;">
      <h3 class="text-sm font-medium text-ink">${escapeHtml(title)}</h3>
      <p class="mt-2 text-xs text-body">${escapeHtml(message)}</p>
      <div class="mt-4 flex gap-2">
        <button class="confirm-cancel h-9 flex-1 cursor-pointer rounded-md border border-hairline bg-canvas px-4 text-sm text-body transition-colors hover:bg-canvas-soft">Cancel</button>
        <button class="confirm-ok h-9 flex-1 cursor-pointer rounded-md bg-error px-4 text-sm font-medium text-on-primary transition-opacity hover:opacity-90">Continue</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector(".confirm-cancel")!.addEventListener("click", () => overlay.remove());
  overlay.querySelector(".confirm-ok")!.addEventListener("click", () => {
    overlay.remove();
    onConfirm();
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  requestAnimationFrame(() => {
    (overlay.querySelector(".confirm-cancel") as HTMLElement)?.focus();
  });
}

// ─── Toast (reuses the same pattern from task.ts) ───

function showToast(message: string, actionLabel: string, actionCallback: () => void): void {
  const existing = document.getElementById("settings-toast");
  if (existing) {
    existing.classList.add("exit");
    existing.addEventListener("animationend", () => existing.remove(), { once: true });
    setTimeout(() => { if (existing.parentNode) existing.remove(); }, 300);
  }

  const toast = document.createElement("div");
  toast.id = "settings-toast";
  toast.setAttribute("role", "alert");
  toast.setAttribute("aria-live", "assertive");
  toast.className = "fixed bottom-6 left-1/2 z-[400] -translate-x-1/2 flex items-center gap-3 rounded-[10px] bg-ink px-4 py-2.5 text-sm text-on-primary shadow-lg";

  const span = document.createElement("span");
  span.textContent = message;

  const btn = document.createElement("button");
  btn.className = "rounded-md px-3 py-1 text-xs font-medium text-on-primary transition-colors";
  btn.style.background = "#ffffff1a";
  btn.textContent = actionLabel;
  btn.addEventListener("click", () => {
    actionCallback();
    toast.remove();
  });

  toast.appendChild(span);
  toast.appendChild(btn);
  document.body.appendChild(toast);
  btn.focus();

  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.add("exit");
      toast.addEventListener("animationend", () => toast.remove(), { once: true });
    }
  }, 4000);
}

// ─── Init ───

export function initSettings(): void {
  // Apply settings from storage on startup
  const settings = loadSettings();
  applyTheme(settings.theme);

  // Wire up settings button clicks
  document.querySelectorAll("[data-open-settings]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openSettings();
    });
  });

  // Wire up settings overlay close
  const overlay = document.getElementById("settings-overlay");
  if (overlay) {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeSettings();
    });
  }

  // Wire up close button
  const closeBtn = document.getElementById("settings-close");
  if (closeBtn) closeBtn.addEventListener("click", closeSettings);

  // Wire up Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const overlay = document.getElementById("settings-overlay");
      if (overlay && !overlay.classList.contains("hidden")) {
        closeSettings();
        e.preventDefault();
      }
    }
  });

  // Wire up theme radio buttons
  document.querySelectorAll<HTMLInputElement>('input[name="settings-theme"]').forEach((el) => {
    el.addEventListener("change", () => {
      if (el.checked) handleThemeChange(el.value);
    });
  });

  // Wire up default view radio buttons
  document.querySelectorAll<HTMLInputElement>('input[name="settings-default-view"]').forEach((el) => {
    el.addEventListener("change", () => {
      if (el.checked) handleDefaultViewChange(el.value);
    });
  });

  // Wire up default sort radio buttons
  document.querySelectorAll<HTMLInputElement>('input[name="settings-default-sort"]').forEach((el) => {
    el.addEventListener("change", () => {
      if (el.checked) handleDefaultSortChange(el.value);
    });
  });

  // Wire up data action buttons
  document.getElementById("settings-export")?.addEventListener("click", exportData);
  document.getElementById("settings-import")?.addEventListener("click", importData);
  document.getElementById("settings-clear")?.addEventListener("click", clearAllData);

  // Wire up backup buttons
  document.getElementById("backup-restore-latest")?.addEventListener("click", () => {
    closeSettings();
    if (confirm("Restore the latest backup? All current data will be replaced.")) {
      restoreLatest();
    }
  });
  document.getElementById("backup-view-all")?.addEventListener("click", () => {
    renderBackupBrowser();
  });
  document.getElementById("backup-delete-all")?.addEventListener("click", () => {
    if (confirm("Delete all backups? This cannot be undone.")) {
      deleteAllBackups();
      updateBackupUI();
    }
  });

  // Focus trap inside settings modal
  if (overlay) {
    overlay.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const focusable = overlay.querySelectorAll<HTMLElement>(
        'button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }
}
