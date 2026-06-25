import type { Filter, RepeatType, SortOption, Task } from "../types/task";
import type { Tag } from "../types/tag";
import { getState, setState } from "./store";
import { saveTasks, saveTags, saveCollapsed } from "./storage";
import { escapeHtml, formatDate, generateId, isOverdue, getTodayStr } from "./utils";
import { renderDashboard } from "./dashboard";
import { recordCompletion, removeCompletionIfEmpty } from "./stats";
import { CAT_COLORS, CAT_NAMES, PRIORITY_WEIGHT, REPEAT_LABELS, getTagColor } from "./constants";

let taskList: HTMLElement;
let emptyState: HTMLElement;
let titleInput: HTMLInputElement;
let descInput: HTMLTextAreaElement;
let priorityInput: HTMLSelectElement;
let dueInput: HTMLInputElement;
let categoryInput: HTMLSelectElement;
let form: HTMLFormElement;
let formWrap: HTMLElement;
let formToggle: HTMLElement;
let formCancel: HTMLElement;
let totalCount: HTMLElement;
let completedCount: HTMLElement;
let remainingCount: HTMLElement;
let progressFill: HTMLElement;
let progressPct: HTMLElement;
let progressTrack: HTMLElement;
let searchInput: HTMLInputElement;
let sortSelect: HTMLSelectElement;
let statLabel1: HTMLElement;
let statLabel2: HTMLElement;
let statLabel3: HTMLElement;
let announceTimer: ReturnType<typeof setTimeout> | null = null;
let repeatInput: HTMLSelectElement;
let repeatIntervalInput: HTMLInputElement;
let repeatUnitInput: HTMLSelectElement;

// Inline edit state
let editingTaskId: string | null = null;
type EditMode = "single" | "future" | null;
let editMode: EditMode = null;

// Undo delete state
let pendingDeleteTasks: Task[] = [];
let pendingDeleteTimer: ReturnType<typeof setTimeout> | null = null;

// Subtask inline add state
let addingSubtaskParentId: string | null = null;

// Subtask helpers
function getSubtasks(parentId: string): Task[] {
  const { tasks } = getState();
  return tasks.filter((t) => t.parentId === parentId).sort((a, b) => a.createdAt - b.createdAt);
}

function getParentTask(parentId: string): Task | undefined {
  const { tasks } = getState();
  return tasks.find((t) => t.id === parentId);
}

function isParentCollapsed(parentId: string): boolean {
  const { collapsedParentIds } = getState();
  return collapsedParentIds.includes(parentId);
}

function toggleCollapse(parentId: string): void {
  const { collapsedParentIds, tasks } = getState();
  const parent = tasks.find((t) => t.id === parentId);
  if (!parent) return;

  const newCollapsed = collapsedParentIds.includes(parentId)
    ? collapsedParentIds.filter((id) => id !== parentId)
    : [...collapsedParentIds, parentId];

  setState({ collapsedParentIds: newCollapsed });
  saveCollapsed(newCollapsed);
  render();
}

function getEligibleParents(excludeId?: string): Task[] {
  const { tasks } = getState();
  return tasks.filter(
    (t) =>
      !t.parentId &&
      !t.completed &&
      t.id !== excludeId &&
      !tasks.some((sub) => sub.parentId === t.id)
  );
}

function addSubtask(parentId: string, title: string): void {
  const { tasks } = getState();
  const parent = tasks.find((t) => t.id === parentId);
  if (!parent) return;

  const newSubtask: Task = {
    id: generateId(),
    title: title.trim(),
    description: "",
    priority: "low",
    dueDate: "",
    category: parent.category,
    completed: false,
    createdAt: Date.now(),
    repeatType: "none",
    repeatInterval: 1,
    repeatEndDate: "",
    lastCompleted: "",
    seriesId: undefined,
    tagIds: [...(parent.tagIds || [])],
    parentId,
  };

  const updatedTasks = [newSubtask, ...tasks];
  setState({ tasks: updatedTasks });
  saveTasks(updatedTasks);

  // Ensure parent is expanded when adding subtask
  const { collapsedParentIds } = getState();
  if (collapsedParentIds.includes(parentId)) {
    const newCollapsed = collapsedParentIds.filter((id) => id !== parentId);
    setState({ collapsedParentIds: newCollapsed });
    saveCollapsed(newCollapsed);
  }

  render();
}

function deleteSubtask(id: string): void {
  const { tasks } = getState();
  const task = tasks.find((t) => t.id === id);
  if (!task || !task.parentId) return;

  performDelete([task]);
}

function toggleSubtask(id: string): void {
  const { tasks } = getState();
  const task = tasks.find((t) => t.id === id);
  if (!task || !task.parentId) return;

  task.completed = !task.completed;
  if (task.completed) {
    task.lastCompleted = getTodayStr();
    recordCompletion(getTodayStr());
  } else {
    const completedDate = task.lastCompleted;
    task.lastCompleted = "";
    removeCompletionIfEmpty(completedDate);
  }

  setState({ tasks: [...tasks] });
  saveTasks(tasks);
  render();
}

function startAddSubtask(parentId: string): void {
  cancelEdit();
  addingSubtaskParentId = parentId;
  render();
}

function cancelAddSubtask(): void {
  addingSubtaskParentId = null;
  render();
}

function saveAddSubtask(parentId: string): void {
  const input = document.querySelector(`[data-subtask-input="${parentId}"]`) as HTMLInputElement;
  if (!input) return;

  const title = input.value.trim();
  if (!title) return;

  addingSubtaskParentId = null;
  addSubtask(parentId, title);
}

export function initDOM(): void {
  form = document.getElementById("todo-form") as HTMLFormElement;
  titleInput = document.getElementById("task-title") as HTMLInputElement;
  descInput = document.getElementById("task-desc") as HTMLTextAreaElement;
  priorityInput = document.getElementById("task-priority") as HTMLSelectElement;
  dueInput = document.getElementById("task-due") as HTMLInputElement;
  categoryInput = document.getElementById("task-category") as HTMLSelectElement;
  taskList = document.getElementById("task-list") as HTMLElement;
  emptyState = document.getElementById("empty-state") as HTMLElement;
  searchInput = document.getElementById("search-input") as HTMLInputElement;
  sortSelect = document.getElementById("sort-select") as HTMLSelectElement;
  totalCount = document.getElementById("total-count") as HTMLElement;
  completedCount = document.getElementById("completed-count") as HTMLElement;
  remainingCount = document.getElementById("remaining-count") as HTMLElement;
  progressFill = document.getElementById("progress-fill") as HTMLElement;
  progressPct = document.getElementById("progress-pct") as HTMLElement;
  progressTrack = document.querySelector(".progress-track") as HTMLElement;
  formWrap = document.getElementById("form-wrap") as HTMLElement;
  formToggle = document.getElementById("form-toggle") as HTMLElement;
  formCancel = document.getElementById("form-cancel") as HTMLElement;
  statLabel1 = document.getElementById("stat-label-1") as HTMLElement;
  statLabel2 = document.getElementById("stat-label-2") as HTMLElement;
  statLabel3 = document.getElementById("stat-label-3") as HTMLElement;
  repeatInput = document.getElementById("task-repeat") as HTMLSelectElement;
  repeatIntervalInput = document.getElementById("repeat-interval") as HTMLInputElement;
  repeatUnitInput = document.getElementById("repeat-unit") as HTMLSelectElement;
}

function getNextDueDate(currentDate: string, repeatType: RepeatType, repeatInterval: number): string | null {
  if (!currentDate) return null;
  const date = new Date(currentDate + "T12:00:00");
  if (isNaN(date.getTime())) return null;

  switch (repeatType) {
    case "daily": {
      date.setDate(date.getDate() + 1);
      break;
    }
    case "weekdays": {
      do { date.setDate(date.getDate() + 1); }
      while (date.getDay() === 0 || date.getDay() === 6);
      break;
    }
    case "weekly": {
      date.setDate(date.getDate() + 7);
      break;
    }
    case "monthly": {
      const day = date.getDate();
      date.setMonth(date.getMonth() + 1);
      if (date.getDate() !== day) date.setDate(0);
      break;
    }
    case "yearly": {
      date.setFullYear(date.getFullYear() + 1);
      break;
    }
    case "custom-days": {
      date.setDate(date.getDate() + repeatInterval);
      break;
    }
    case "custom-weeks": {
      date.setDate(date.getDate() + repeatInterval * 7);
      break;
    }
    default: return null;
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getRepeatLabel(repeatType: RepeatType, repeatInterval?: number): string {
  if (repeatType === "none") return "";
  if (repeatType === "custom-days") return `Every ${repeatInterval || 3} days`;
  if (repeatType === "custom-weeks") return `Every ${repeatInterval || 1} weeks`;
  return REPEAT_LABELS[repeatType] || repeatType;
}

const VIEW_NAMES: Record<string, string> = {
  all: "All Tasks",
  today: "Today",
  upcoming: "Upcoming",
  overdue: "Overdue",
  active: "Active",
  completed: "Completed",
};

const EMPTY_STATE_CONTENT: Record<string, { title: string; description: string; icon: string }> = {
  all: {
    title: "All Tasks",
    description: "No tasks yet. Add one above.",
    icon: "all",
  },
  today: {
    title: "Today's Tasks",
    description: "Nothing scheduled for today.",
    icon: "today",
  },
  upcoming: {
    title: "Upcoming Tasks",
    description: "You're all caught up for the coming days.",
    icon: "upcoming",
  },
  overdue: {
    title: "Overdue Tasks",
    description: "Excellent! You have no overdue tasks.",
    icon: "overdue",
  },
  active: {
    title: "Active Tasks",
    description: "No active tasks.",
    icon: "active",
  },
  completed: {
    title: "Completed Tasks",
    description: "No completed tasks.",
    icon: "completed",
  },
};

export function getFilteredTasks(): Task[] {
  const { tasks, currentFilter, currentCategory, currentSort, searchQuery, activeTagId, tags } = getState();
  let filtered = [...tasks];

  const today = getTodayStr();

  // Smart view filters
  if (currentFilter === "today") {
    filtered = filtered.filter((t) => !t.completed && t.dueDate === today);
  } else if (currentFilter === "upcoming") {
    filtered = filtered.filter((t) => !t.completed && t.dueDate > today);
  } else if (currentFilter === "overdue") {
    filtered = filtered.filter((t) => !t.completed && t.dueDate < today);
  } else if (currentFilter === "active") {
    filtered = filtered.filter((t) => !t.completed);
  } else if (currentFilter === "completed") {
    filtered = filtered.filter((t) => t.completed);
  }

  // Only show parent tasks (no parentId) in the main list.
  // Subtasks are rendered nested under their parents.
  filtered = filtered.filter((t) => !t.parentId);

  if (currentCategory !== "all") filtered = filtered.filter((t) => t.category === currentCategory);

  if (activeTagId) {
    filtered = filtered.filter((t) => t.tagIds && t.tagIds.includes(activeTagId));
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    filtered = filtered.filter((t) => {
      if (t.title.toLowerCase().includes(q)) return true;
      if (t.description && t.description.toLowerCase().includes(q)) return true;
      if (t.tagIds && t.tagIds.some((tagId) => {
        const tag = tags.find((tg) => tg.id === tagId);
        return tag && tag.name.toLowerCase().includes(q);
      })) return true;
      return false;
    });
  }

  filtered.sort((a, b) => {
    if (currentFilter === "today") {
      const pDiff = (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      if (pDiff !== 0) return pDiff;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      const dDiff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      if (dDiff !== 0) return dDiff;
      return a.createdAt - b.createdAt;
    }
    if (currentFilter === "upcoming" || currentFilter === "overdue") {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    switch (currentSort) {
      case "oldest": return a.createdAt - b.createdAt;
      case "priority": return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      case "due-date": {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      default: return b.createdAt - a.createdAt;
    }
  });

  return filtered;
}

function updateStats(filtered: Task[]): void {
  const { tasks, currentFilter } = getState();
  const today = getTodayStr();

  // Helper variables
  const allTasksCount = tasks.length;
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const remainingTasksCount = tasks.filter((t) => !t.completed).length;

  // 1. Calculate and update badge counts on the sidebar
  const filterKeys = ["all", "today", "upcoming", "overdue", "active", "completed"];
  filterKeys.forEach((f) => {
    const elList = document.querySelectorAll(`[data-filter-count="${f}"]`);
    let count = 0;
    if (f === "all") {
      count = allTasksCount;
    } else if (f === "today") {
      count = tasks.filter((t) => !t.completed && t.dueDate === today).length;
    } else if (f === "upcoming") {
      count = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate > today).length;
    } else if (f === "overdue") {
      count = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today).length;
    } else if (f === "active") {
      count = remainingTasksCount;
    } else if (f === "completed") {
      count = completedTasksCount;
    }
    elList.forEach((el) => {
      el.textContent = `(${count})`;
    });
  });

  // 2. Update category list counts (original logic)
  const cats = ["personal", "work", "shopping", "health", "other", "all"];
  cats.forEach((c) => {
    const el = document.querySelector(`[data-cat-count="${c}"]`);
    if (el) el.textContent = c === "all" ? String(allTasksCount) : String(tasks.filter((t) => t.category === c).length);
  });

  // 3. Smart view specific statistics cards update
  if (!statLabel1 || !statLabel2 || !statLabel3) return;

  if (currentFilter === "today") {
    const todayTasks = tasks.filter((t) => t.dueDate === today);
    const scheduledToday = todayTasks.length;
    const remainingToday = todayTasks.filter((t) => !t.completed).length;
    const completedToday = todayTasks.filter((t) => t.completed).length;
    const completionPct = scheduledToday === 0 ? 0 : Math.round((completedToday / scheduledToday) * 100);
    const overdueCount = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today).length;

    statLabel1.textContent = "Scheduled Today";
    totalCount.textContent = String(scheduledToday);

    if (overdueCount > 0) {
      statLabel2.textContent = "Overdue Today";
      completedCount.textContent = String(overdueCount);
    } else {
      statLabel2.textContent = "Completion %";
      completedCount.textContent = `${completionPct}%`;
    }

    statLabel3.textContent = "Remaining";
    remainingCount.textContent = String(remainingToday);

    updateProgressBar(completionPct);

  } else if (currentFilter === "upcoming") {
    const upcomingTasks = tasks.filter((t) => t.dueDate && t.dueDate > today);
    const upcomingTasksCount = upcomingTasks.length;
    const remainingUpcoming = upcomingTasks.filter((t) => !t.completed);
    const remainingUpcomingCount = remainingUpcoming.length;

    const sortedUpcoming = [...remainingUpcoming].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    const nextDueStr = sortedUpcoming.length > 0 ? formatDate(sortedUpcoming[0].dueDate) : "None";

    statLabel1.textContent = "Upcoming Tasks";
    totalCount.textContent = String(upcomingTasksCount);

    statLabel2.textContent = "Next Due";
    completedCount.textContent = nextDueStr;

    statLabel3.textContent = "Remaining";
    remainingCount.textContent = String(remainingUpcomingCount);

    const completedUpcoming = upcomingTasks.filter((t) => t.completed).length;
    const upcomingPct = upcomingTasksCount === 0 ? 0 : Math.round((completedUpcoming / upcomingTasksCount) * 100);
    updateProgressBar(upcomingPct);

  } else if (currentFilter === "overdue") {
    const overdueTasks = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today);
    const overdueCount = overdueTasks.length;

    const sortedOverdue = [...overdueTasks].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    const oldestDueStr = sortedOverdue.length > 0 ? formatDate(sortedOverdue[0].dueDate) : "None";

    statLabel1.textContent = "Overdue Tasks";
    totalCount.textContent = String(overdueCount);

    statLabel2.textContent = "Oldest Due";
    completedCount.textContent = oldestDueStr;

    statLabel3.textContent = "Remaining";
    remainingCount.textContent = String(overdueCount);

    updateProgressBar(0);

  } else if (currentFilter === "active") {
    statLabel1.textContent = "Active Tasks";
    totalCount.textContent = String(remainingTasksCount);

    statLabel2.textContent = "Completion %";
    const overallPct = allTasksCount === 0 ? 0 : Math.round((completedTasksCount / allTasksCount) * 100);
    completedCount.textContent = `${overallPct}%`;

    statLabel3.textContent = "Remaining";
    remainingCount.textContent = String(remainingTasksCount);

    updateProgressBar(overallPct);

  } else if (currentFilter === "completed") {
    statLabel1.textContent = "Completed Tasks";
    totalCount.textContent = String(completedTasksCount);

    statLabel2.textContent = "Completion %";
    const overallPct = allTasksCount === 0 ? 0 : Math.round((completedTasksCount / allTasksCount) * 100);
    completedCount.textContent = `${overallPct}%`;

    statLabel3.textContent = "Total Tasks";
    remainingCount.textContent = String(allTasksCount);

    updateProgressBar(overallPct);

  } else {
    statLabel1.textContent = "Total";
    totalCount.textContent = String(allTasksCount);

    statLabel2.textContent = "Completed";
    completedCount.textContent = String(completedTasksCount);

    statLabel3.textContent = "Remaining";
    remainingCount.textContent = String(remainingTasksCount);

    const overallPct = allTasksCount === 0 ? 0 : Math.round((completedTasksCount / allTasksCount) * 100);
    updateProgressBar(overallPct);
  }
}

function updateProgressBar(pct: number): void {
  progressFill.style.width = pct + "%";
  progressPct.textContent = pct + "%";
  if (progressTrack) {
    progressTrack.setAttribute("aria-valuenow", String(pct));
  }
}

function updateEmptyState(): void {
  const { currentFilter } = getState();
  const content = EMPTY_STATE_CONTENT[currentFilter] || EMPTY_STATE_CONTENT.all;

  const titleEl = document.getElementById("empty-state-title");
  const descEl = document.getElementById("empty-state-desc");
  const iconContainer = document.getElementById("empty-state-icon-container");

  if (titleEl) {
    titleEl.textContent = content.title;
  }
  if (descEl) {
    descEl.textContent = content.description;
  }
  if (iconContainer) {
    iconContainer.innerHTML = "";
    const template = document.querySelector(`[data-empty-icon="${content.icon}"] svg`);
    if (template) {
      iconContainer.appendChild(template.cloneNode(true));
    }
  }
}

export function render(): void {
  const { showDashboard } = getState();

  if (showDashboard) {
    const dashboard = document.getElementById("dashboard-container");
    const mainView = document.getElementById("main-view");
    if (dashboard && mainView) {
      dashboard.classList.remove("hidden");
      mainView.classList.add("hidden");
      renderDashboard();
      updateSidebarTags();
    }
    return;
  }

  const mainView = document.getElementById("main-view");
  const dashboard = document.getElementById("dashboard-container");
  if (mainView && dashboard) {
    mainView.classList.remove("hidden");
    dashboard.classList.add("hidden");
  }

  // Preserve unsaved edit input values across re-render
  let savedEdit: { title?: string; desc?: string; tagInput?: string } | null = null;
  if (editingTaskId) {
    const titleEl = document.querySelector(`[data-edit-title="${editingTaskId}"]`) as HTMLInputElement | null;
    if (titleEl) {
      const descEl = document.querySelector(`[data-edit-desc="${editingTaskId}"]`) as HTMLTextAreaElement | null;
      const tagEl = document.querySelector(`[data-edit-tag-input="${editingTaskId}"]`) as HTMLInputElement | null;
      savedEdit = {
        title: titleEl.value,
        desc: descEl?.value ?? "",
        tagInput: tagEl?.value ?? "",
      };
    }
  }

  const filtered = getFilteredTasks();

  if (filtered.length === 0) {
    taskList.innerHTML = "";
    emptyState.classList.remove("hidden");
    emptyState.classList.add("empty-state-enter");
    updateEmptyState();
    updateStats(filtered);
    updateSidebarTags();
    return;
  }
  emptyState.classList.add("hidden");
  emptyState.classList.remove("empty-state-enter");

  const { tags: allTags } = getState();

  const parentRows = filtered.map((task, i) => {
    const isEditing = editingTaskId === task.id;
    const overdue = isOverdue(task.dueDate) && !task.completed;
    const catColor = CAT_COLORS[task.category] || "var(--color-mute)";
    const subtasks = getSubtasks(task.id);
    const hasSubtasks = subtasks.length > 0;
    const collapsed = isParentCollapsed(task.id);
    const completedSubs = subtasks.filter((s) => s.completed).length;
    const subProgress = hasSubtasks ? Math.round((completedSubs / subtasks.length) * 100) : -1;

    const tagBadges = task.tagIds && task.tagIds.length > 0
      ? task.tagIds.map((tagId) => {
          const tag = allTags.find((t) => t.id === tagId);
          return tag
            ? `<span class="tag-badge" style="color:${tag.color}"><span class="tag-dot" style="background:${tag.color}" aria-hidden="true"></span>${escapeHtml(tag.name)}</span>`
            : "";
        }).join("")
      : "";

    if (isEditing) {
      return renderEditCard(task);
    }

    const parentHtml = `<div class="task-enter group stat-card flex items-start gap-3 transition-shadow hover:shadow-[0_0_0_1px_#00000014_inset,0px_2px_4px_#0000000a]" style="animation-delay:${Math.min(i * 30, 200)}ms" data-id="${task.id}">
      <div class="priority-line min-h-[40px] self-stretch" style="background:${task.priority === "high" ? "var(--color-error)" : task.priority === "medium" ? "var(--color-warning)" : "var(--color-hairline-strong)"}"></div>
      ${hasSubtasks ? `<button class="subtask-chevron ${collapsed ? "collapsed" : ""}" data-collapse="${task.id}" aria-label="${collapsed ? "Expand" : "Collapse"} subtasks" type="button">
        <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M4 6L8 10L12 6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>` : `<div class="w-[18px] shrink-0"></div>`}
      <button class="mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border transition-colors ${task.completed ? "border-link bg-link" : "border-hairline hover:border-hairline-strong"}" data-toggle="${task.id}" aria-label="${task.completed ? "Mark incomplete" : "Mark complete"}">
        ${task.completed ? `<svg class="h-3 w-3 text-white checkbox-check" fill="none" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ""}
      </button>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-sm font-medium leading-5 text-ink ${task.completed ? "line-through text-mute" : ""}">${escapeHtml(task.title)}</h3>
          <span class="cat-badge bg-canvas-soft" style="color:${catColor}"><span class="cat-dot" style="background:${catColor}" aria-hidden="true"></span>${CAT_NAMES[task.category] || task.category}</span>
          ${task.priority === "high" ? `<span class="cat-badge bg-error-soft text-error-deep">High</span>` : task.priority === "medium" ? `<span class="cat-badge bg-warning-soft text-warning-deep">Med</span>` : `<span class="cat-badge bg-canvas-soft-2 text-body">Low</span>`}
          ${task.repeatType !== "none" ? `<span class="cat-badge bg-canvas-soft text-mute" title="${getRepeatLabel(task.repeatType, task.repeatInterval)}">${getRepeatLabel(task.repeatType, task.repeatInterval)}</span>` : ""}
          ${tagBadges}
          ${collapsed && hasSubtasks ? `<span class="subtask-count-badge">${subtasks.length > 1 ? subtasks.length + " subtasks" : "1 subtask"}</span>` : ""}
        </div>
        ${hasSubtasks && subProgress >= 0 ? `<div class="mt-1.5 h-[3px] w-full rounded-full bg-canvas-soft-2 overflow-hidden">
          <div class="h-full rounded-full bg-ink transition-all" style="width:${subProgress}%"></div>
        </div>` : ""}
        ${task.description ? `<p class="mt-0.5 text-xs leading-4 text-body ${task.completed ? "line-through text-mute" : ""}">${escapeHtml(task.description)}</p>` : ""}
        <div class="mt-1.5 flex items-center gap-3 text-xs text-mute">
          ${task.dueDate ? `<span class="${overdue ? "font-medium text-error" : ""}">${overdue ? "Overdue: " : ""}${formatDate(task.dueDate)}</span>` : ""}
          <span>${formatDate(new Date(task.createdAt).toISOString().split("T")[0])}</span>
        </div>
      </div>
      <div class="task-actions flex shrink-0 gap-0.5">
        <button data-edit="${task.id}" class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-mute transition-colors hover:bg-canvas-soft hover:text-ink" aria-label="Edit ${escapeHtml(task.title)}">
          <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M11.5 2.5L13.5 4.5L5.5 12.5L2.5 13.5L3.5 10.5L11.5 2.5Z" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <button data-delete="${task.id}" class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-mute transition-colors hover:bg-error-soft hover:text-error" aria-label="Delete ${escapeHtml(task.title)}">
          <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M3 4H13M6 4V2.5C6 2.22386 6.22386 2 6.5 2H9.5C9.77614 2 10 2.22386 10 2.5V4M5.5 7V12M10.5 7V12M12.5 4L12 13C12 13.5523 11.5523 14 11 14H5C4.44772 14 4 13.5523 4 13L3.5 4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
    </div>`;

    // Subtask list
    let subtaskHtml = "";
    if (!collapsed && (hasSubtasks || addingSubtaskParentId === task.id)) {
      subtaskHtml = `<div class="subtask-group" data-parent-id="${task.id}">`;

      subtasks.forEach((sub, si) => {
        const subEditing = editingTaskId === sub.id;
        if (subEditing) {
          subtaskHtml += renderEditCard(sub);
          return;
        }
        subtaskHtml += renderSubtaskRow(sub, si);
      });

      if (addingSubtaskParentId === task.id) {
        subtaskHtml += `<div class="subtask-add-form">
          <input type="text" data-subtask-input="${task.id}" class="subtask-add-input" placeholder="Add subtask..." autocomplete="off" aria-label="New subtask title" />
          <div class="subtask-add-actions">
            <button data-subtask-save="${task.id}" class="edit-save-btn" aria-label="Add subtask">Add</button>
            <button data-subtask-cancel="${task.id}" class="edit-cancel-btn" aria-label="Cancel">Cancel</button>
          </div>
        </div>`;
      } else {
        subtaskHtml += `<button data-add-subtask="${task.id}" class="subtask-add-btn" aria-label="Add subtask">
          <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M8 3V13M3 8H13" stroke-width="1.5" stroke-linecap="round"/></svg>
          Subtask
        </button>`;
      }

      subtaskHtml += `</div>`;
    }

    return parentHtml + subtaskHtml;
  }).join("");

  taskList.innerHTML = parentRows;

  // Restore unsaved edit input values re-rendered
  if (editingTaskId && savedEdit) {
    const titleEl = document.querySelector(`[data-edit-title="${editingTaskId}"]`) as HTMLInputElement | null;
    if (titleEl) {
      titleEl.value = savedEdit.title ?? "";
      const descEl = document.querySelector(`[data-edit-desc="${editingTaskId}"]`) as HTMLTextAreaElement | null;
      if (descEl) descEl.value = savedEdit.desc ?? "";
      const tagEl = document.querySelector(`[data-edit-tag-input="${editingTaskId}"]`) as HTMLInputElement | null;
      if (tagEl) tagEl.value = savedEdit.tagInput ?? "";
    }
  }

  updateStats(filtered);
  updateSidebarTags();
  populateParentSelect();

  // Focus the edit input if in edit mode
  if (editingTaskId) {
    const editInput = document.querySelector(`[data-edit-title="${editingTaskId}"]`) as HTMLInputElement;
    if (editInput) editInput.focus();
  }
}

function renderEditCard(task: Task): string {
  const { tags: allTags } = getState();
  const catColor = CAT_COLORS[task.category] || "var(--color-mute)";
  const repeatOpts = (sel: string) => `
    <select data-edit-repeat="${task.id}" class="h-7 rounded-md border border-hairline bg-canvas px-2 text-xs text-ink outline-none focus:border-hairline-strong">
      <option value="none" ${sel === "none" ? "selected" : ""}>None</option>
      <option value="daily" ${sel === "daily" ? "selected" : ""}>Daily</option>
      <option value="weekdays" ${sel === "weekdays" ? "selected" : ""}>Weekdays</option>
      <option value="weekly" ${sel === "weekly" ? "selected" : ""}>Weekly</option>
      <option value="monthly" ${sel === "monthly" ? "selected" : ""}>Monthly</option>
      <option value="yearly" ${sel === "yearly" ? "selected" : ""}>Yearly</option>
      <option value="custom" ${sel === "custom-days" || sel === "custom-weeks" ? "selected" : ""}>Custom...</option>
    </select>`;

  const isCustom = task.repeatType === "custom-days" || task.repeatType === "custom-weeks";
  const customHtml = `<div class="edit-custom-config flex items-center gap-1 mt-1 text-xs text-mute ${isCustom ? "" : "hidden"}">
      <span>Every</span>
      <input data-edit-interval="${task.id}" type="number" value="${task.repeatInterval}" min="1" class="h-6 w-12 rounded border border-hairline bg-canvas px-1 text-xs text-ink outline-none" />
      <select data-edit-unit="${task.id}" class="h-6 rounded border border-hairline bg-canvas text-xs text-ink outline-none">
        <option value="days" ${task.repeatType === "custom-days" ? "selected" : ""}>Days</option>
        <option value="weeks" ${task.repeatType === "custom-weeks" ? "selected" : ""}>Weeks</option>
      </select>
    </div>`;

  return `<div class="task-enter stat-card flex items-start gap-3" data-id="${task.id}">
    <div class="priority-line min-h-[40px] self-stretch" style="background:${task.priority === "high" ? "var(--color-error)" : task.priority === "medium" ? "var(--color-warning)" : "var(--color-hairline-strong)"}"></div>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2 mb-2">
        <span class="cat-badge bg-canvas-soft" style="color:${catColor}"><span class="cat-dot" style="background:${catColor}" aria-hidden="true"></span>${CAT_NAMES[task.category] || task.category}</span>
        ${task.priority === "high" ? `<span class="cat-badge bg-error-soft text-error-deep">High</span>` : task.priority === "medium" ? `<span class="cat-badge bg-warning-soft text-warning-deep">Med</span>` : `<span class="cat-badge bg-canvas-soft-2 text-body">Low</span>`}
        ${task.parentId ? "" : repeatOpts(task.repeatType)}
      </div>
      ${task.parentId ? "" : customHtml}
      <label for="edit-title-${task.id}" class="sr-only">Edit title</label>
      <input id="edit-title-${task.id}" class="edit-input" type="text" value="${escapeHtml(task.title)}" data-edit-title="${task.id}" placeholder="Task title" autocomplete="off" />
      <label for="edit-desc-${task.id}" class="sr-only">Edit description</label>
      <textarea id="edit-desc-${task.id}" class="edit-input edit-textarea mt-2" data-edit-desc="${task.id}" placeholder="Description" rows="2">${escapeHtml(task.description)}</textarea>
      <div class="flex mt-1.5 gap-3 text-xs text-mute">
        ${task.dueDate ? `<span>Due: ${formatDate(task.dueDate)}</span>` : ""}
        <span>${formatDate(new Date(task.createdAt).toISOString().split("T")[0])}</span>
        ${task.repeatType !== "none" ? `<span>${getRepeatLabel(task.repeatType, task.repeatInterval)}</span>` : ""}
      </div>
      <div class="flex flex-wrap items-center gap-1 mt-2" data-edit-tags-wrapper="${task.id}">
        ${task.tagIds && task.tagIds.length > 0
          ? task.tagIds.map((tagId) => {
              const tag = allTags.find((t) => t.id === tagId);
              return tag
                ? `<span class="tag-badge" style="color:${tag.color}"><span class="tag-dot" style="background:${tag.color}" aria-hidden="true"></span>${escapeHtml(tag.name)}<button type="button" data-edit-remove-tag="${tag.id}" class="tag-remove-btn" aria-label="Remove tag ${escapeHtml(tag.name)}">&times;</button><input type="hidden" value="${tag.id}" /></span>`
                : "";
            }).join("")
          : ""}
        <input type="text" data-edit-tag-input="${task.id}" placeholder="Add tag..." class="h-7 min-w-[80px] flex-1 rounded border border-hairline bg-canvas px-2 text-xs text-ink outline-none focus:border-hairline-strong" />
      </div>
      <div class="edit-actions">
        <button class="edit-save-btn" data-edit-save="${task.id}" aria-label="Save changes">Save</button>
        <button class="edit-cancel-btn" data-edit-cancel="${task.id}" aria-label="Cancel editing">Cancel</button>
      </div>
    </div>
  </div>`;
}

function renderSubtaskRow(sub: Task, index: number): string {
  const subOverdue = isOverdue(sub.dueDate) && !sub.completed;

  return `<div class="task-enter group subtask-row flex items-start gap-2 pl-4" style="animation-delay:${Math.min(index * 20, 100)}ms" data-id="${sub.id}">
    <button class="mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-[3px] border transition-colors ${sub.completed ? "border-link bg-link" : "border-hairline hover:border-hairline-strong"}" data-toggle="${sub.id}" aria-label="${sub.completed ? "Mark incomplete" : "Mark complete"}">
      ${sub.completed ? `<svg class="h-2.5 w-2.5 text-white checkbox-check" fill="none" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ""}
    </button>
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-1.5">
        <span class="text-sm leading-5 text-body ${sub.completed ? "line-through text-mute" : ""}">${escapeHtml(sub.title)}</span>
      </div>
      <div class="flex items-center gap-2 text-xs text-mute mt-0.5">
        ${sub.dueDate ? `<span class="${subOverdue ? "font-medium text-error" : ""}">${formatDate(sub.dueDate)}</span>` : ""}
        <span>${formatDate(new Date(sub.createdAt).toISOString().split("T")[0])}</span>
      </div>
    </div>
    <div class="task-actions flex shrink-0 gap-0.5">
      <button data-edit="${sub.id}" class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-mute transition-colors hover:bg-canvas-soft hover:text-ink" aria-label="Edit ${escapeHtml(sub.title)}">
        <svg class="h-3 w-3" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M11.5 2.5L13.5 4.5L5.5 12.5L2.5 13.5L3.5 10.5L11.5 2.5Z" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <button data-delete="${sub.id}" class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-mute transition-colors hover:bg-error-soft hover:text-error" aria-label="Delete ${escapeHtml(sub.title)}">
        <svg class="h-3 w-3" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M3 4H13M6 4V2.5C6 2.22386 6.22386 2 6.5 2H9.5C9.77614 2 10 2.22386 10 2.5V4M5.5 7V12M10.5 7V12M12.5 4L12 13C12 13.5523 11.5523 14 11 14H5C4.44772 14 4 13.5523 4 13L3.5 4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
  </div>`;
}

export function startEdit(id: string): void {
  cancelEdit();
  editingTaskId = id;
  render();
}

export function saveEdit(id: string): void {
  const titleEl = document.querySelector(`[data-edit-title="${id}"]`) as HTMLInputElement;
  const descEl = document.querySelector(`[data-edit-desc="${id}"]`) as HTMLTextAreaElement;
  if (!titleEl) return;

  const newTitle = titleEl.value.trim();
  if (!newTitle) return;

  const { tasks } = getState();
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  task.title = newTitle;
  task.description = descEl ? descEl.value.trim() : "";

  let newRepeatType: RepeatType = task.repeatType;
  let newRepeatInterval: number = task.repeatInterval;

  const repeatEdit = document.querySelector(`[data-edit-repeat="${id}"]`) as HTMLSelectElement;
  if (repeatEdit) {
    const val = repeatEdit.value;
    if (val === "custom") {
      const intervalEl = document.querySelector(`[data-edit-interval="${id}"]`) as HTMLInputElement;
      const unitEl = document.querySelector(`[data-edit-unit="${id}"]`) as HTMLSelectElement;
      const interval = parseInt(intervalEl?.value || "1", 10);
      const unit = unitEl?.value || "days";
      newRepeatType = unit === "days" ? "custom-days" : "custom-weeks";
      newRepeatInterval = interval;
    } else {
      newRepeatType = val as RepeatType;
      newRepeatInterval = 1;
    }
    task.repeatType = newRepeatType;
    task.repeatInterval = newRepeatInterval;
  }

  // Handle tag changes
  const tagWrapper = document.querySelector(`[data-edit-tags-wrapper="${id}"]`);
  if (tagWrapper) {
    const hiddenInputs = tagWrapper.querySelectorAll<HTMLInputElement>('input[type="hidden"]');
    const existingTagIds = Array.from(hiddenInputs).map((inp) => inp.value);

    const tagInput = tagWrapper.querySelector<HTMLInputElement>(`[data-edit-tag-input="${id}"]`);
    const newTagNames = tagInput
      ? tagInput.value.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const { tags: currentTags } = getState();
    let updatedTags = [...currentTags];

    newTagNames.forEach((name) => {
      const existing = updatedTags.find((t) => t.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        existingTagIds.push(existing.id);
      } else {
        const newTag: Tag = {
          id: generateId(),
          name,
          color: getTagColor(updatedTags.length),
        };
        updatedTags.push(newTag);
        existingTagIds.push(newTag.id);
      }
    });

    task.tagIds = existingTagIds;

    if (updatedTags.length > currentTags.length) {
      setState({ tags: updatedTags });
      saveTags(updatedTags);
    }
  }

  if (editMode === "future" && task.seriesId) {
    const futureTasks = tasks.filter(
      (t) => t.id !== id && t.seriesId === task.seriesId && !t.completed && t.dueDate && task.dueDate && t.dueDate >= task.dueDate
    );
    futureTasks.forEach((t) => {
      t.title = newTitle;
      t.description = task.description;
      t.repeatType = newRepeatType;
      t.repeatInterval = newRepeatInterval;
      if (tagWrapper) t.tagIds = [...task.tagIds];
    });
  }

  editMode = null;
  editingTaskId = null;
  setState({ tasks: [...tasks] });
  saveTasks(tasks);
  render();
}

export function cancelEdit(): void {
  if (editingTaskId) {
    editingTaskId = null;
    editMode = null;
    render();
  }
}

export function startEditCurrent(): void {
  if (editingTaskId) {
    saveEdit(editingTaskId);
  }
}

function getRepeatTypeFromForm(): { repeatType: RepeatType; repeatInterval: number } {
  const val = repeatInput.value;
  if (val === "custom") {
    const interval = parseInt(repeatIntervalInput.value, 10) || 1;
    const unit = repeatUnitInput.value;
    return { repeatType: unit === "days" ? "custom-days" : "custom-weeks", repeatInterval: interval };
  }
  return { repeatType: val as RepeatType, repeatInterval: 1 };
}

export function addTask(e: Event): void {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;

  const { tasks, tags } = getState();

  // Parse tag input
  const tagInput = document.getElementById("task-tags") as HTMLInputElement;
  const tagNames = tagInput
    ? tagInput.value.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const tagIds: string[] = [];
  let updatedTags = [...tags];

  tagNames.forEach((name) => {
    const existing = updatedTags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      tagIds.push(existing.id);
    } else {
      const newTag: Tag = {
        id: generateId(),
        name,
        color: getTagColor(updatedTags.length),
      };
      updatedTags.push(newTag);
      tagIds.push(newTag.id);
    }
  });

  const { repeatType, repeatInterval } = getRepeatTypeFromForm();
  const seriesId = repeatType !== "none" ? generateId() : undefined;

  const parentSelect = document.getElementById("task-parent") as HTMLSelectElement;
  const parentId = parentSelect ? parentSelect.value || null : null;

  const updatedTasks: Task[] = [
    {
      id: generateId(),
      title,
      description: descInput.value.trim(),
      priority: priorityInput.value as Task["priority"],
      dueDate: dueInput.value,
      category: categoryInput.value as Task["category"],
      completed: false,
      createdAt: Date.now(),
      repeatType,
      repeatInterval,
      repeatEndDate: "",
      lastCompleted: "",
      seriesId,
      tagIds,
      parentId,
    },
    ...tasks,
  ];

  setState({ tasks: updatedTasks, tags: updatedTags });
  saveTasks(updatedTasks);
  saveTags(updatedTags);
  form.reset();
  repeatInput.value = "none";
  document.getElementById("repeat-custom-config")?.classList.add("hidden");
  formWrap.classList.remove("open");
  formToggle.style.display = "flex";
  formToggle.setAttribute("aria-expanded", "false");
  render();
  formToggle.focus();
}

export function toggleTask(id: string): void {
  const { tasks, showDashboard } = getState();
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  if (task.completed) {
    const completedDate = task.lastCompleted;
    task.completed = false;
    task.lastCompleted = "";
    setState({ tasks: [...tasks] });
    saveTasks(tasks);
    removeCompletionIfEmpty(completedDate);
    render();
    return;
  }

  task.completed = true;
  task.lastCompleted = getTodayStr();
  recordCompletion(getTodayStr());

  let updatedTasks = [...tasks];

  if (task.repeatType !== "none") {
    const nextDate = getNextDueDate(task.dueDate, task.repeatType, task.repeatInterval);
    if (nextDate && (!task.repeatEndDate || nextDate <= task.repeatEndDate)) {
      const newTask: Task = {
        id: generateId(),
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: nextDate,
        category: task.category,
        completed: false,
        createdAt: Date.now(),
        repeatType: task.repeatType,
        repeatInterval: task.repeatInterval,
        repeatEndDate: task.repeatEndDate,
        lastCompleted: task.lastCompleted,
        seriesId: task.seriesId,
        tagIds: [...(task.tagIds || [])],
      };
      updatedTasks = [newTask, ...updatedTasks];
    }
  }

  setState({ tasks: updatedTasks });
  saveTasks(updatedTasks);
  render();

  requestAnimationFrame(() => {
    const container = showDashboard
      ? document.getElementById("dashboard-container")
      : taskList;
    if (!container) return;
    const toggles = container.querySelectorAll("[data-toggle]");
    const idx = Array.from(toggles).findIndex((b) => (b as HTMLElement).dataset.toggle === id);
    const nextToggle = toggles[idx + 1] || toggles[idx - 1] || toggles[0] as HTMLElement;
    if (nextToggle) nextToggle.focus();
  });
}

function dismissToast(): void {
  const existing = document.getElementById("toast-container");
  if (existing) {
    existing.classList.add("exit");
    existing.addEventListener("animationend", () => existing.remove(), { once: true });
    setTimeout(() => { if (existing.parentNode) existing.remove(); }, 300);
  }
}

function showToast(message: string, actionLabel: string, actionCallback: () => void): void {
  dismissToast();

  const toast = document.createElement("div");
  toast.id = "toast-container";
  toast.setAttribute("role", "alert");
  toast.setAttribute("aria-live", "assertive");

  const span = document.createElement("span");
  span.textContent = message;

  const btn = document.createElement("button");
  btn.className = "toast-undo-btn";
  btn.textContent = actionLabel;
  btn.addEventListener("click", () => {
    actionCallback();
    dismissToast();
  });

  toast.appendChild(span);
  toast.appendChild(btn);
  document.body.appendChild(toast);

  btn.focus();
}

function showRecurringDeleteDialog(taskId: string, seriesTasks: Task[]): void {
  const taskToDelete = seriesTasks.find((t) => t.id === taskId)!;

  const overlay = document.createElement("div");
  overlay.className = "fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-sm";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Delete recurring task");

  overlay.innerHTML = `
    <div class="mx-4 w-80 rounded-lg bg-canvas p-6 shadow-xl">
      <h3 class="text-sm font-medium text-ink">Delete recurring task</h3>
      <p class="mt-1 text-xs text-body">What would you like to delete?</p>
      <div class="mt-4 flex flex-col gap-2">
        <button class="recur-delete-this h-9 cursor-pointer rounded-md border border-hairline bg-canvas px-4 text-sm text-body transition-colors hover:bg-canvas-soft">Delete only this occurrence</button>
        <button class="recur-delete-future h-9 cursor-pointer rounded-md border border-hairline bg-canvas px-4 text-sm text-body transition-colors hover:bg-canvas-soft">Delete this and future occurrences</button>
        <button class="recur-delete-series h-9 cursor-pointer rounded-md bg-error px-4 text-sm font-medium text-on-primary transition-opacity hover:opacity-90">Delete entire recurring series</button>
        <button class="recur-delete-cancel mt-1 h-9 cursor-pointer rounded-md px-4 text-sm text-mute transition-colors hover:text-ink">Cancel</button>
      </div>
    </div>
  `;

  overlay.querySelector(".recur-delete-this")!.addEventListener("click", () => {
    overlay.remove();
    performDelete([taskToDelete]);
  });

  overlay.querySelector(".recur-delete-future")!.addEventListener("click", () => {
    overlay.remove();
    const futureTasks = seriesTasks.filter((t) => {
      if (t.id === taskToDelete.id) return true;
      if (t.completed) return false;
      if (!taskToDelete.dueDate || !t.dueDate) return false;
      return t.dueDate >= taskToDelete.dueDate;
    });
    performDelete(futureTasks);
  });

  overlay.querySelector(".recur-delete-series")!.addEventListener("click", () => {
    overlay.remove();
    performDelete(seriesTasks);
  });

  overlay.querySelector(".recur-delete-cancel")!.addEventListener("click", () => {
    overlay.remove();
  });

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  document.body.appendChild(overlay);
  requestAnimationFrame(() => {
    (overlay.querySelector(".recur-delete-cancel") as HTMLElement)?.focus();
  });
}

function performDelete(deletedTasks: Task[]): void {
  if (pendingDeleteTimer) {
    clearTimeout(pendingDeleteTimer);
    saveTasks(getState().tasks);
    pendingDeleteTasks = [];
    pendingDeleteTimer = null;
    dismissToast();
  }

  const { tasks } = getState();
  const ids = new Set(deletedTasks.map((t) => t.id));
  const remaining = tasks.filter((t) => !ids.has(t.id));
  setState({ tasks: remaining });
  render();

  pendingDeleteTasks = deletedTasks;

  pendingDeleteTimer = setTimeout(() => {
    saveTasks(getState().tasks);
    pendingDeleteTasks = [];
    pendingDeleteTimer = null;
    dismissToast();
  }, 5000);

  const msg = deletedTasks.length > 1 ? `${deletedTasks.length} tasks deleted` : "Task deleted";
  showToast(msg, "Undo", () => {
    if (pendingDeleteTasks.length > 0) {
      if (pendingDeleteTimer) clearTimeout(pendingDeleteTimer);
      const { tasks: currentTasks } = getState();
      setState({ tasks: [...currentTasks, ...pendingDeleteTasks] });
      saveTasks([...currentTasks, ...pendingDeleteTasks]);
      pendingDeleteTasks = [];
      pendingDeleteTimer = null;
      render();
    }
  });
}

export function deleteTask(id: string): void {
  const { tasks } = getState();
  const taskToDelete = tasks.find((t) => t.id === id);
  if (!taskToDelete) return;

  if (taskToDelete.repeatType !== "none" && taskToDelete.seriesId) {
    const allRelated = tasks.filter((t) => t.seriesId === taskToDelete.seriesId);
    showRecurringDeleteDialog(id, allRelated);
    return;
  }

  performDelete([taskToDelete]);
}

function showRecurringEditDialog(taskId: string): void {
  const overlay = document.createElement("div");
  overlay.className = "fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-sm";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Edit recurring task");

  overlay.innerHTML = `
    <div class="mx-4 w-80 rounded-lg bg-canvas p-6 shadow-xl">
      <h3 class="text-sm font-medium text-ink">Edit recurring task</h3>
      <p class="mt-1 text-xs text-body">How would you like to edit?</p>
      <div class="mt-4 flex flex-col gap-2">
        <button class="recur-edit-this h-9 cursor-pointer rounded-md border border-hairline bg-canvas px-4 text-sm text-body transition-colors hover:bg-canvas-soft">Edit only this occurrence</button>
        <button class="recur-edit-future h-9 cursor-pointer rounded-md border border-hairline bg-canvas px-4 text-sm text-body transition-colors hover:bg-canvas-soft">Edit this and future occurrences</button>
        <button class="recur-edit-cancel mt-1 h-9 cursor-pointer rounded-md px-4 text-sm text-mute transition-colors hover:text-ink">Cancel</button>
      </div>
    </div>
  `;

  overlay.querySelector(".recur-edit-this")!.addEventListener("click", () => {
    overlay.remove();
    editMode = "single";
    startEdit(taskId);
  });

  overlay.querySelector(".recur-edit-future")!.addEventListener("click", () => {
    overlay.remove();
    editMode = "future";
    startEdit(taskId);
  });

  overlay.querySelector(".recur-edit-cancel")!.addEventListener("click", () => {
    overlay.remove();
  });

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  document.body.appendChild(overlay);
  requestAnimationFrame(() => {
    (overlay.querySelector(".recur-edit-cancel") as HTMLElement)?.focus();
  });
}

export function editTask(id: string): void {
  const { tasks } = getState();
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  if (task.repeatType !== "none" && task.seriesId) {
    showRecurringEditDialog(id);
    return;
  }

  startEdit(id);
}

export function activateSidebarFilter(filter: string): void {
  document.querySelectorAll("[data-sidebar-filter]").forEach((b) => {
    const isActive = (b as HTMLElement).dataset.filter === filter;
    b.classList.toggle("active", isActive);
    b.setAttribute("aria-current", String(isActive));
  });
  document.querySelectorAll(".filter-btn").forEach((b) => {
    const isActive = (b as HTMLElement).dataset.filter === filter;
    b.classList.toggle("bg-canvas", isActive);
    b.classList.toggle("shadow-[0_0_0_1px_#00000014]", isActive);
    b.classList.toggle("font-medium", isActive);
    b.classList.toggle("text-body", !isActive);
    b.setAttribute("aria-current", String(isActive));
  });
  announceView(filter);
}

export function activateCategory(cat: string): void {
  document.querySelectorAll("[data-sidebar-cat]").forEach((b) => {
    const isActive = (b as HTMLElement).dataset.category === cat;
    b.classList.toggle("active", isActive);
    b.setAttribute("aria-current", String(isActive));
  });
}

export function updateSidebarTags(): void {
  const { tags } = getState();
  const html = tags.map((tag) => `
    <button data-tag="${tag.id}" class="sidebar-btn" data-sidebar-tag aria-current="false">
      <span class="cat-dot" style="background:${tag.color}" aria-hidden="true"></span>
      ${escapeHtml(tag.name)}
    </button>
  `).join("");
  const container1 = document.getElementById("sidebar-tags");
  const container2 = document.getElementById("mobile-sidebar-tags");
  if (container1) container1.innerHTML = html;
  if (container2) container2.innerHTML = html;
}

export function activateTag(tagId: string | null): void {
  document.querySelectorAll("[data-sidebar-tag]").forEach((b) => {
    const btnTagId = (b as HTMLElement).dataset.tag;
    const isActive = tagId === null ? btnTagId === "all" : btnTagId === tagId;
    b.classList.toggle("active", isActive);
    b.setAttribute("aria-current", String(isActive));
  });
}

export function handleTaskListClick(e: Event): void {
  const target = e.target as HTMLElement;

  // Subtask save/cancel
  const subSaveBtn = target.closest("[data-subtask-save]") as HTMLElement | null;
  if (subSaveBtn) { e.stopPropagation(); saveAddSubtask(subSaveBtn.dataset.subtaskSave!); return; }

  const subCancelBtn = target.closest("[data-subtask-cancel]") as HTMLElement | null;
  if (subCancelBtn) { e.stopPropagation(); cancelAddSubtask(); return; }

  // Collapse/expand
  const collapseBtn = target.closest("[data-collapse]") as HTMLElement | null;
  if (collapseBtn) { e.stopPropagation(); toggleCollapse(collapseBtn.dataset.collapse!); return; }

  // Add subtask button
  const addSubBtn = target.closest("[data-add-subtask]") as HTMLElement | null;
  if (addSubBtn) { e.stopPropagation(); startAddSubtask(addSubBtn.dataset.addSubtask!); return; }

  // Edit save/cancel buttons
  const saveBtn = target.closest("[data-edit-save]") as HTMLElement | null;
  if (saveBtn) { e.stopPropagation(); saveEdit(saveBtn.dataset.editSave!); return; }

  const cancelBtn = target.closest("[data-edit-cancel]") as HTMLElement | null;
  if (cancelBtn) { e.stopPropagation(); cancelEdit(); return; }

  // Tag removal in edit mode
  const removeTagBtn = target.closest("[data-edit-remove-tag]") as HTMLElement | null;
  if (removeTagBtn) {
    e.stopPropagation();
    if (!editingTaskId) return;
    const wrapper = removeTagBtn.closest(`[data-edit-tags-wrapper]`) as HTMLElement | null;
    const badge = removeTagBtn.closest(".tag-badge") as HTMLElement | null;
    if (wrapper && badge) {
      badge.remove();
    }
    return;
  }

  // Regular actions
  const toggleBtn = target.closest("[data-toggle]") as HTMLElement | null;
  if (toggleBtn) {
    const { tasks } = getState();
    const task = tasks.find((t) => t.id === toggleBtn!.dataset.toggle);
    if (task && task.parentId) {
      toggleSubtask(toggleBtn.dataset.toggle!);
    } else {
      toggleTask(toggleBtn.dataset.toggle!);
    }
    return;
  }
  const deleteBtn = target.closest("[data-delete]") as HTMLElement | null;
  if (deleteBtn) { deleteTask(deleteBtn.dataset.delete!); return; }
  const editBtn = target.closest("[data-edit]") as HTMLElement | null;
  if (editBtn) { editTask(editBtn.dataset.edit!); }
}

export function handleEditKeydown(e: KeyboardEvent): void {
  const target = e.target as HTMLElement;
  if (editingTaskId) {
    const editTitle = target.closest("[data-edit-title]") as HTMLElement | null;
    if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && editTitle) {
      e.preventDefault();
      saveEdit(editingTaskId);
      return;
    }
  }
}

function populateParentSelect(): void {
  const select = document.getElementById("task-parent") as HTMLSelectElement;
  if (!select) return;
  const { tasks } = getState();
  const currentValue = select.value;
  const eligible = tasks.filter((t) => !t.parentId && !t.completed);
  select.innerHTML = `<option value="">No parent</option>`;
  eligible.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = t.title;
    if (t.id === currentValue) opt.selected = true;
    select.appendChild(opt);
  });
}

export function handleFormToggle(): void {
  formWrap.classList.add("open");
  formToggle.style.display = "none";
  formToggle.setAttribute("aria-expanded", "true");
  populateParentSelect();
  titleInput.focus();
}

export function handleFormCancel(): void {
  formWrap.classList.remove("open");
  formToggle.style.display = "flex";
  formToggle.setAttribute("aria-expanded", "false");
  form.reset();
  repeatInput.value = "none";
  document.getElementById("repeat-custom-config")?.classList.add("hidden");
  formToggle.focus();
}

export function handleSearchInput(e: Event): void {
  const value = (e.target as HTMLInputElement).value;
  setState({ searchQuery: value });
  render();
}

export function handleSortChange(e: Event): void {
  const value = (e.target as HTMLSelectElement).value;
  setState({ currentSort: value as SortOption });
  render();
}

function announceView(filter: string): void {
  if (announceTimer) {
    clearTimeout(announceTimer);
  }
  announceTimer = setTimeout(() => {
    const announcer = document.getElementById("view-announce");
    if (announcer) {
      announcer.textContent = `Smart View: ${VIEW_NAMES[filter] || filter}`;
    }
    announceTimer = null;
  }, 150);
}

// ── First-run onboarding ──
const ONBOARDING_KEY = "todo-app-onboarded";

function hasOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_KEY) === "true";
  } catch {
    return false;
  }
}

function seedSampleData(): void {
  const { tasks, tags } = getState();
  if (tasks.length > 0) return;

  const getToday = (): string => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const tagId1 = generateId();
  const tagId2 = generateId();

  const sampleTags = [
    { id: tagId1, name: "getting-started", color: "var(--color-tag-blue)" },
    { id: tagId2, name: "recurring", color: "var(--color-tag-purple)" },
  ];

  const today = getToday();
  const seriesId = generateId();

  const sampleTasks: Task[] = [
    {
      id: generateId(),
      title: "Explore Smart Views",
      description: 'Click "Today", "Upcoming", or "Active" in the sidebar to filter your tasks.',
      priority: "medium",
      dueDate: today,
      category: "personal",
      completed: false,
      createdAt: Date.now() - 2000,
      repeatType: "none",
      repeatInterval: 1,
      repeatEndDate: "",
      lastCompleted: "",
      tagIds: [tagId1],
      parentId: null,
    },
    {
      id: generateId(),
      title: "Daily standup prep",
      description: "Complete this task to see it regenerate for tomorrow (recurring weekdays).",
      priority: "high",
      dueDate: today,
      category: "work",
      completed: false,
      createdAt: Date.now() - 1000,
      repeatType: "weekdays",
      repeatInterval: 1,
      repeatEndDate: "",
      lastCompleted: "",
      tagIds: [tagId2],
      parentId: null,
      seriesId,
    },
  ];

  setState({ tasks: sampleTasks, tags: sampleTags, currentFilter: "all" });
  saveTasks(sampleTasks);
  saveTags(sampleTags);
}

export function showWelcome(): void {
  const overlay = document.getElementById("welcome-overlay");
  if (!overlay) return;
  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  (overlay.querySelector("#welcome-dismiss") as HTMLElement)?.focus();
}

export function dismissOnboarding(): void {
  const overlay = document.getElementById("welcome-overlay");
  if (overlay) {
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
  }
  try { localStorage.setItem(ONBOARDING_KEY, "true"); } catch { /* ignore */ }
}

export function checkAndShowOnboarding(): void {
  if (hasOnboarded()) return;

  const dismissBtn = document.getElementById("welcome-dismiss");
  if (dismissBtn) {
    dismissBtn.addEventListener("click", () => {
      dismissOnboarding();
    });
  }

  seedSampleData();
  render();
  updateSidebarTags();
  showWelcome();
}

export { searchInput, sortSelect, taskList, form, formToggle, formCancel, editingTaskId };
