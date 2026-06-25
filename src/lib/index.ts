import type { Filter, Category } from "../types/task";
import { loadTasks, saveTasks, loadTags, loadCollapsed } from "./storage";
import { getState, setState } from "./store";
import { generateId } from "./utils";
import { loadSettings, initSettings } from "./settings";
import { initKeyboard } from "./keyboard";
import { renderDashboard } from "./dashboard";
import {
  initDOM,
  render,
  addTask,
  handleTaskListClick,
  handleFormToggle,
  handleFormCancel,
  handleSearchInput,
  handleSortChange,
  handleEditKeydown,
  activateSidebarFilter,
  activateCategory,
  updateSidebarTags,
  activateTag,
  checkAndShowOnboarding,
  form,
  formToggle,
  formCancel,
  taskList,
  searchInput,
  sortSelect,
} from "./task";

initDOM();

const saved = loadTasks();
let migrated = false;
saved.forEach((t: any) => {
  if (!t.tagIds) t.tagIds = [];
  if (t.parentId === undefined) t.parentId = null;
  if (t.repeatType !== "none" && !t.seriesId) {
    t.seriesId = generateId();
    migrated = true;
  }
});
if (migrated) saveTasks(saved);
if (saved.length > 0) {
  setState({ tasks: saved });
}

const savedTags = loadTags();
if (savedTags.length > 0) {
  setState({ tags: savedTags });
}

const savedCollapsed = loadCollapsed();
if (savedCollapsed.length > 0) {
  setState({ collapsedParentIds: savedCollapsed });
}

// Load and apply settings
const settings = loadSettings();
setState({
  currentFilter: settings.defaultView as Filter,
  currentSort: settings.defaultSort as SortOption,
});

render();
activateSidebarFilter(settings.defaultView as string);
updateSidebarTags();
checkAndShowOnboarding();
initSettings();
initKeyboard();

form.addEventListener("submit", addTask);
taskList.addEventListener("click", handleTaskListClick);
taskList.addEventListener("keydown", handleEditKeydown);
taskList.addEventListener("change", (e: Event) => {
  const target = e.target as HTMLElement;
  const repeatSelect = target.closest("[data-edit-repeat]") as HTMLSelectElement | null;
  if (repeatSelect) {
    const config = repeatSelect.parentElement?.querySelector(".edit-custom-config");
    if (config) {
      config.classList.toggle("hidden", repeatSelect.value !== "custom");
    }
  }
});
document.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Escape") {
    // Close mobile sidebar if open
    const mobileSidebar = document.getElementById("mobile-sidebar");
    if (mobileSidebar && !mobileSidebar.classList.contains("-translate-x-full")) {
      closeMobile();
      return;
    }
  }
});
formToggle.addEventListener("click", handleFormToggle);
formCancel.addEventListener("click", handleFormCancel);
searchInput.addEventListener("input", handleSearchInput);
sortSelect.addEventListener("change", handleSortChange);

// Repeat custom config toggle
const repeatSelect = document.getElementById("task-repeat") as HTMLSelectElement;
const repeatConfig = document.getElementById("repeat-custom-config");
if (repeatSelect && repeatConfig) {
  repeatSelect.addEventListener("change", () => {
    repeatConfig.classList.toggle("hidden", repeatSelect.value !== "custom");
  });
}

document.querySelectorAll("[data-sidebar-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const filter = (btn as HTMLElement).dataset.filter!;
    setState({ currentFilter: filter as Filter });
    activateSidebarFilter(filter);
    render();
  });
});

document.querySelectorAll("[data-sidebar-cat]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const cat = (btn as HTMLElement).dataset.category!;
    setState({ currentCategory: cat as Category | "all" });
    activateCategory(cat);
    render();
  });
});

document.querySelectorAll("[data-sidebar-tag]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tagId = (btn as HTMLElement).dataset.tag!;
    const activeTagId = tagId === "all" ? null : tagId;
    setState({ activeTagId });
    activateTag(activeTagId);
    render();
  });
});

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const filter = (btn as HTMLElement).dataset.filter!;
    setState({ currentFilter: filter as Filter });
    activateSidebarFilter(filter);
    render();
  });
});

const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const mobileCloseBtn = document.getElementById("mobile-close-btn");
const mobileOverlay = document.getElementById("mobile-overlay");
const mobileSidebar = document.getElementById("mobile-sidebar");

function openMobile() {
  mobileOverlay!.classList.remove("hidden");
  mobileOverlay!.setAttribute("aria-hidden", "false");
  mobileSidebar!.classList.remove("-translate-x-full");
  mobileSidebar!.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => mobileCloseBtn?.focus());
}

function closeMobile() {
  mobileOverlay!.classList.add("hidden");
  mobileOverlay!.setAttribute("aria-hidden", "true");
  mobileSidebar!.classList.add("-translate-x-full");
  mobileSidebar!.setAttribute("aria-hidden", "true");
  mobileMenuBtn?.focus();
}

mobileMenuBtn?.addEventListener("click", openMobile);
mobileCloseBtn?.addEventListener("click", closeMobile);
mobileOverlay?.addEventListener("click", closeMobile);

// ── Dashboard toggle ──
document.querySelectorAll("[data-dashboard-toggle]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const { showDashboard } = getState();
    setState({ showDashboard: !showDashboard });
    render();
  });
});

// ── Dashboard container events (toggle, edit, delete) ──
const dashboardContainer = document.getElementById("dashboard-container");
if (dashboardContainer) {
  dashboardContainer.addEventListener("click", handleTaskListClick);
  dashboardContainer.addEventListener("keydown", handleEditKeydown);
  dashboardContainer.addEventListener("click", (e: Event) => {
    const target = e.target as HTMLElement;
    const btn = target.closest("[data-dash-new-task]") as HTMLElement | null;
    if (btn) {
      e.stopPropagation();
      setState({ showDashboard: false });
      render();
      requestAnimationFrame(() => {
        (document.getElementById("task-title") as HTMLInputElement)?.focus();
      });
      return;
    }
    const quickNote = target.closest("[data-dash-quick-note]") as HTMLElement | null;
    if (quickNote) {
      e.stopPropagation();
      setState({ showDashboard: false });
      render();
      requestAnimationFrame(() => {
        const input = document.getElementById("task-title") as HTMLInputElement;
        if (input) {
          input.value = "";
          input.focus();
        }
      });
      return;
    }
    const reviewOverdue = target.closest("[data-dash-review-overdue]") as HTMLElement | null;
    if (reviewOverdue) {
      e.stopPropagation();
      setState({ showDashboard: false, currentFilter: "overdue" as Filter });
      render();
      activateSidebarFilter("overdue");
      return;
    }
    const openSettings = target.closest("[data-dash-open-settings]") as HTMLElement | null;
    if (openSettings) {
      e.stopPropagation();
      const settingsBtn = document.querySelector("[data-open-settings]") as HTMLElement | null;
      settingsBtn?.click();
      return;
    }
  });
}
