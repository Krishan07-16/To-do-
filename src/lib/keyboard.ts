import type { Filter } from "../types/task";
import { getState, setState } from "./store";
import {
  searchInput,
  handleFormToggle,
  handleFormCancel,
  cancelEdit,
  startEditCurrent,
  activateSidebarFilter,
  render,
} from "./task";
import { openSettings, loadSettings, saveSettings, applyTheme } from "./settings";
import { escapeHtml } from "./utils";

// ─── Types ───

interface Command {
  id: string;
  label: string;
  description: string;
  shortcut?: string;
  action: () => void;
}

// ─── Command Definitions ───

const COMMANDS: Command[] = [
  { id: "search", label: "Search Tasks", description: "Focus the search input", shortcut: "/", action: focusSearch },
  { id: "today", label: "Jump to Today", description: "Show tasks due today", action: () => jumpToFilter("today") },
  { id: "upcoming", label: "Jump to Upcoming", description: "Show upcoming tasks", action: () => jumpToFilter("upcoming") },
  { id: "overdue", label: "Jump to Overdue", description: "Show overdue tasks", action: () => jumpToFilter("overdue") },
  { id: "active", label: "Jump to Active", description: "Show active tasks", action: () => jumpToFilter("active") },
  { id: "completed", label: "Jump to Completed", description: "Show completed tasks", action: () => jumpToFilter("completed") },
  { id: "settings", label: "Open Settings", description: "Open the settings panel", shortcut: "⌘,", action: openSettings },
  { id: "theme", label: "Toggle Theme", description: "Cycle light / dark / system", action: toggleTheme },
];

// ─── Command Palette State ───

let paletteOpen = false;
let paletteActiveIndex = 0;
let paletteResults: Command[] = [...COMMANDS];

// ─── Help Overlay State ───

let helpOpen = false;
let helpOpener: HTMLElement | null = null;

// ─── Actions ───

function focusSearch(): void {
  searchInput?.focus();
}

function openNewTask(): void {
  // Only if not already editing a task
  if (getState().tasks.length >= 0) {
    handleFormToggle();
  }
}

function jumpToFilter(filter: string): void {
  setState({ currentFilter: filter as Filter });
  activateSidebarFilter(filter);
  render();
}

function toggleTheme(): void {
  const settings = loadSettings();
  const order: Array<"light" | "dark" | "system"> = ["light", "dark", "system"];
  const idx = order.indexOf(settings.theme);
  const next = order[(idx + 1) % order.length];
  settings.theme = next;
  saveSettings(settings);
  applyTheme(settings.theme);

  // Update radio buttons if settings panel is open
  const radio = document.querySelector<HTMLInputElement>(`input[name="settings-theme"][value="${next}"]`);
  if (radio) radio.checked = true;
}

function closeAll(): void {
  // Priority order: command palette → help overlay → (others handled by existing handlers)
  if (paletteOpen) { closeCommandPalette(); return; }
  if (helpOpen) { closeHelp(); return; }
}

// ─── Command Palette ───

let paletteOpener: HTMLElement | null = null;

function openCommandPalette(): void {
  const overlay = document.getElementById("command-palette-overlay");
  if (!overlay) return;
  if (!overlay.classList.contains("hidden")) return;

  paletteOpener = document.activeElement as HTMLElement;
  paletteOpen = true;
  paletteActiveIndex = 0;
  paletteResults = [...COMMANDS];
  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");

  const input = document.getElementById("command-palette-input") as HTMLInputElement;
  if (input) {
    input.value = "";
    renderCommandResults();
    requestAnimationFrame(() => input.focus());
  }
}

function closeCommandPalette(): void {
  const overlay = document.getElementById("command-palette-overlay");
  if (!overlay) return;
  paletteOpen = false;
  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
  paletteOpener?.focus();
  paletteOpener = null;
}

function renderCommandResults(): void {
  const list = document.getElementById("command-palette-results");
  if (!list) return;

  const query = (document.getElementById("command-palette-input") as HTMLInputElement)?.value || "";
  paletteResults = !query.trim()
    ? [...COMMANDS]
    : COMMANDS.filter(
        (c) =>
          c.label.toLowerCase().includes(query.toLowerCase()) ||
          c.description.toLowerCase().includes(query.toLowerCase())
      );

  if (paletteActiveIndex >= paletteResults.length) {
    paletteActiveIndex = 0;
  }

  if (paletteResults.length === 0) {
    list.innerHTML = `<div class="command-empty">No commands found</div>`;
    return;
  }

  list.innerHTML = paletteResults
    .map(
      (c, i) =>
        `<button class="command-item${i === paletteActiveIndex ? " active" : ""}" data-command-id="${c.id}" role="option" aria-selected="${i === paletteActiveIndex}">
          <div class="command-item-label">${escapeHtml(c.label)}</div>
          <div class="command-item-desc">${escapeHtml(c.description)}</div>
          ${c.shortcut ? `<kbd class="command-item-kbd">${c.shortcut}</kbd>` : ""}
        </button>`
    )
    .join("");
}

function executeActiveCommand(): void {
  if (paletteResults.length === 0) return;
  const cmd = paletteResults[paletteActiveIndex];
  if (!cmd) return;
  closeCommandPalette();
  cmd.action();
}

function navigatePalette(direction: -1 | 1): void {
  const len = paletteResults.length;
  if (len === 0) return;
  paletteActiveIndex = (paletteActiveIndex + direction + len) % len;
  renderCommandResults();

  // Scroll active item into view
  const list = document.getElementById("command-palette-results");
  if (!list) return;
  const active = list.querySelector(".command-item.active") as HTMLElement | null;
  active?.scrollIntoView({ block: "nearest" });
}

// ─── Help Overlay ───

function openHelp(): void {
  const overlay = document.getElementById("help-overlay");
  if (!overlay) return;
  helpOpener = document.activeElement as HTMLElement;
  helpOpen = true;
  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");

  requestAnimationFrame(() => {
    const closeBtn = document.getElementById("help-close");
    closeBtn?.focus();
  });
}

function closeHelp(): void {
  const overlay = document.getElementById("help-overlay");
  if (!overlay) return;
  helpOpen = false;
  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
  helpOpener?.focus();
  helpOpener = null;
}

// ─── Init ───

export function initKeyboard(): void {
  document.addEventListener("keydown", (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isEditing = document.activeElement?.closest("[data-edit-title]");
    const isFormOpen = document.getElementById("form-wrap")?.classList.contains("open");
    const isInputFocused = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT";

    // ─── Ctrl/Cmd+K: Command Palette ───
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      if (paletteOpen) {
        closeCommandPalette();
      } else {
        openCommandPalette();
      }
      return;
    }

    // ─── ? : Help Overlay ───
    if (e.key === "?" && !isInputFocused && !isEditing) {
      e.preventDefault();
      if (helpOpen) {
        closeHelp();
      } else {
        openHelp();
      }
      return;
    }

    // ─── N : New Task ───
    if ((e.key === "n" || e.key === "N") && !isInputFocused && !isEditing && !paletteOpen && !helpOpen) {
      e.preventDefault();
      if (!isFormOpen) {
        openNewTask();
      }
      return;
    }

    // ─── / : Focus Search ───
    if (e.key === "/" && !isInputFocused && !isEditing && !paletteOpen && !helpOpen) {
      e.preventDefault();
      focusSearch();
      return;
    }

    // ─── Escape: Close overlays / clear search / cancel edits ───
    if (e.key === "Escape") {
      // Command palette → close it
      if (paletteOpen) {
        e.preventDefault();
        closeCommandPalette();
        return;
      }

      // Help overlay → close it
      if (helpOpen) {
        e.preventDefault();
        closeHelp();
        return;
      }

      // Search has text → clear it
      if (searchInput && searchInput.value.trim()) {
        e.preventDefault();
        searchInput.value = "";
        setState({ searchQuery: "" });
        render();
        return;
      }

      // Editing → cancel it
      if (document.activeElement?.closest("[data-edit-title]")) {
        e.preventDefault();
        cancelEdit();
        return;
      }

      // Form is open → cancel it
      if (isFormOpen) {
        e.preventDefault();
        handleFormCancel();
        return;
      }

      // Mobile sidebar → close it (handled by existing listener)
      // Settings → close (handled by existing listener)
      return;
    }

    // ─── Ctrl/Cmd+Enter: Save inline edit ───
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      if (isEditing) {
        e.preventDefault();
        startEditCurrent();
        return;
      }
    }
  });

  // ─── Command Palette: Input handling ───
  const paletteInput = document.getElementById("command-palette-input");
  paletteInput?.addEventListener("input", () => {
    paletteActiveIndex = 0;
    renderCommandResults();
  });

  paletteInput?.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      navigatePalette(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      navigatePalette(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      executeActiveCommand();
    } else if (e.key === "Escape") {
      // Handled by document listener
    }
  });

  // ─── Command Palette: Click on items ───
  const resultsList = document.getElementById("command-palette-results");
  resultsList?.addEventListener("click", (e: MouseEvent) => {
    const item = (e.target as HTMLElement).closest("[data-command-id]") as HTMLElement | null;
    if (!item) return;
    const id = item.dataset.commandId;
    const cmd = COMMANDS.find((c) => c.id === id);
    if (cmd) {
      closeCommandPalette();
      cmd.action();
    }
  });

  // ─── Command Palette: Close on backdrop click ───
  const paletteOverlay = document.getElementById("command-palette-overlay");
  paletteOverlay?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === paletteOverlay) closeCommandPalette();
  });

  // ─── Command Palette: Focus trap ───
  paletteOverlay?.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const focusable = paletteOverlay.querySelectorAll<HTMLElement>(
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

  // ─── Help Overlay: Close button ───
  document.getElementById("help-close")?.addEventListener("click", closeHelp);

  // ─── Help Overlay: Close on backdrop click ───
  const helpOverlay = document.getElementById("help-overlay");
  helpOverlay?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === helpOverlay) closeHelp();
  });

  // ─── Help Overlay: Focus trap ───
  helpOverlay?.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const focusable = helpOverlay.querySelectorAll<HTMLElement>(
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
