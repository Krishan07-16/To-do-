import type { Task } from "../types/task";
import type { Tag } from "../types/tag";
import type { Settings } from "../types/settings";
import { BACKUPS_STORAGE_KEY } from "./constants";
import { getState } from "./store";
import { loadSettings } from "./settings";
import { saveTasks, saveTags } from "./storage";
import { escapeHtml } from "./utils";

interface BackupSnapshot {
  id: string;
  timestamp: number;
  tasks: Task[];
  tags: Tag[];
  settings: Settings;
  stats: { completionDates: string[] };
}

const MAX_BACKUPS = 10;

let backupTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleBackup(): void {
  if (backupTimer) clearTimeout(backupTimer);
  backupTimer = setTimeout(() => {
    createBackup();
    backupTimer = null;
  }, 800);
}

function createBackup(): void {
  const { tasks, tags } = getState();
  const settings = loadSettings();
  let stats: { completionDates: string[] } = { completionDates: [] };
  try {
    const raw = localStorage.getItem("todo-app-stats");
    if (raw) stats = JSON.parse(raw);
  } catch { /* ignore */ }

  const snapshot: BackupSnapshot = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    timestamp: Date.now(),
    tasks: JSON.parse(JSON.stringify(tasks)),
    tags: JSON.parse(JSON.stringify(tags)),
    settings: JSON.parse(JSON.stringify(settings)),
    stats: JSON.parse(JSON.stringify(stats)),
  };

  const backups = loadBackups();
  backups.push(snapshot);
  enforceRetention(backups);
  saveBackups(backups);
}

export function createBackupSync(): void {
  createBackup();
}

function loadBackups(): BackupSnapshot[] {
  try {
    const raw = localStorage.getItem(BACKUPS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBackups(backups: BackupSnapshot[]): void {
  try {
    localStorage.setItem(BACKUPS_STORAGE_KEY, JSON.stringify(backups));
  } catch { /* quota exceeded */ }
}

function enforceRetention(backups: BackupSnapshot[]): void {
  if (backups.length > MAX_BACKUPS) {
    backups.sort((a, b) => b.timestamp - a.timestamp);
    backups.length = MAX_BACKUPS;
  }
}

export function getBackupInfo(): { lastBackupTime: string | null; backupCount: number } {
  const backups = loadBackups();
  if (backups.length === 0) return { lastBackupTime: null, backupCount: 0 };
  const sorted = [...backups].sort((a, b) => b.timestamp - a.timestamp);
  const date = new Date(sorted[0].timestamp);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    lastBackupTime: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`,
    backupCount: backups.length,
  };
}

export function restoreLatest(): void {
  const backups = loadBackups();
  if (backups.length === 0) return;
  const sorted = [...backups].sort((a, b) => b.timestamp - a.timestamp);
  restoreFromBackup(sorted[0]);
}

export function restoreFromBackupId(id: string): void {
  const backups = loadBackups();
  const backup = backups.find((b) => b.id === id);
  if (!backup) return;
  restoreFromBackup(backup);
}

function restoreFromBackup(backup: BackupSnapshot): void {
  saveTasks(backup.tasks);
  saveTags(backup.tags);

  try {
    localStorage.setItem("todo-app-settings", JSON.stringify(backup.settings));
  } catch { /* ignore */ }

  try {
    localStorage.setItem("todo-app-stats", JSON.stringify(backup.stats));
  } catch { /* ignore */ }

  location.reload();
}

export function deleteBackupById(id: string): void {
  const backups = loadBackups();
  const filtered = backups.filter((b) => b.id !== id);
  saveBackups(filtered);
}

export function deleteAllBackups(): void {
  try {
    localStorage.removeItem(BACKUPS_STORAGE_KEY);
  } catch { /* ignore */ }
}

export function renderBackupBrowser(): void {
  const existing = document.getElementById("backup-browser-overlay");
  if (existing) existing.remove();

  const backups = loadBackups();
  const sorted = [...backups].sort((a, b) => b.timestamp - a.timestamp);

  const overlay = document.createElement("div");
  overlay.id = "backup-browser-overlay";
  overlay.className = "fixed inset-0 z-[250] flex items-center justify-center bg-ink/30 backdrop-blur-sm";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Backup Browser");

  const pad = (n: number) => String(n).padStart(2, "0");

  const rows = sorted.length === 0
    ? `<p class="text-xs text-mute px-1 py-4">No backups found.</p>`
    : sorted.map((b) => {
        const d = new Date(b.timestamp);
        const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const timeStr = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
        return `<div class="backup-browser-row" data-backup-id="${b.id}">
          <div class="backup-browser-info">
            <span class="backup-browser-date">${escapeHtml(dateStr)}</span>
            <span class="backup-browser-time">${escapeHtml(timeStr)}</span>
          </div>
          <div class="backup-browser-counts">
            <span>${b.tasks.length} tasks</span>
            <span>${b.tags.length} tags</span>
          </div>
          <div class="backup-browser-actions">
            <button class="backup-restore-btn" data-backup-restore="${b.id}">Restore</button>
            <button class="backup-delete-btn" data-backup-delete="${b.id}">Delete</button>
          </div>
        </div>`;
      }).join("");

  overlay.innerHTML = `
    <div class="mx-4 w-[480px] max-w-full rounded-xl bg-canvas p-5 shadow-xl" style="animation: slide-up 0.2s ease-out both;">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm font-semibold text-ink">Backup Browser</h3>
        <button class="backup-browser-close flex h-7 w-7 items-center justify-center rounded-md text-mute transition-colors hover:bg-canvas-soft hover:text-ink" aria-label="Close backup browser">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M4 4L12 12M12 4L4 12" stroke-width="1.5" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="flex flex-col gap-1 max-h-[60vh] overflow-y-auto">${rows}</div>
      <div class="mt-4 flex justify-end">
        <button class="backup-browser-close h-9 cursor-pointer rounded-md border border-hairline bg-canvas px-4 text-sm text-body transition-colors hover:bg-canvas-soft">Close</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelectorAll(".backup-browser-close").forEach((btn) => {
    btn.addEventListener("click", () => overlay.remove());
  });

  overlay.querySelectorAll("[data-backup-restore]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.backupRestore!;
      if (confirm("Restore this backup? All current data will be replaced.")) {
        restoreFromBackupId(id);
      }
    });
  });

  overlay.querySelectorAll("[data-backup-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.backupDelete!;
      deleteBackupById(id);
      overlay.remove();
      renderBackupBrowser();
    });
  });

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  requestAnimationFrame(() => {
    (overlay.querySelector(".backup-browser-close") as HTMLElement)?.focus();
  });
}

export function updateBackupUI(): void {
  const info = getBackupInfo();
  const lastEl = document.getElementById("backup-last-time");
  const countEl = document.getElementById("backup-count");
  if (lastEl) lastEl.textContent = info.lastBackupTime || "Never";
  if (countEl) countEl.textContent = String(info.backupCount);
}
