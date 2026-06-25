import { getState } from "./store";
import { getTodayStr, formatDate, escapeHtml, isOverdue } from "./utils";
import { CAT_COLORS, CAT_NAMES } from "./constants";
import { calculateStreak } from "./stats";

export function renderDashboard(): void {
  const container = document.getElementById("dashboard-container");
  if (!container) return;

  const { tasks, tags: allTags } = getState();
  const today = getTodayStr();
  const todayTasks = tasks.filter(
    (t) => !t.parentId && !t.completed && t.dueDate === today
  );
  const overdueTasks = tasks.filter(
    (t) => !t.parentId && !t.completed && t.dueDate && t.dueDate < today
  );
  const completedToday = tasks.filter(
    (t) => t.completed && t.lastCompleted === today
  ).length;
  const remainingToday = todayTasks.length;
  const overdueCount = overdueTasks.length;

  // Sort focus tasks: overdue first, then high, medium, low
  const focusTasks = [
    ...overdueTasks,
    ...todayTasks.filter((t) => t.priority === "high"),
    ...todayTasks.filter((t) => t.priority === "medium" && t.dueDate !== today),
    ...todayTasks.filter((t) => t.priority === "low" && t.dueDate === today),
  ];
  const uniqueFocusIds = new Set<string>();
  const uniqueFocus = focusTasks.filter((t) => {
    if (uniqueFocusIds.has(t.id)) return false;
    uniqueFocusIds.add(t.id);
    return true;
  });

  // Upcoming: next 5 non-completed parent tasks with future due dates
  const upcoming = tasks
    .filter((t) => !t.parentId && !t.completed && t.dueDate && t.dueDate > today)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const completionPct =
    uniqueFocus.length + overdueCount === 0
      ? 0
      : Math.round(
          (completedToday / (completedToday + uniqueFocus.length)) * 100
        );

  const streak = calculateStreak();

  container.innerHTML = `
    <div class="dashboard">
      <!-- Section 1: Today's Focus -->
      <section class="dashboard-section" aria-labelledby="dash-focus-title">
        <div class="dashboard-section-header">
          <h2 id="dash-focus-title" class="dashboard-section-title">Today's Focus</h2>
          <span class="dashboard-section-meta">${completedToday + remainingToday} tasks &middot; ${completionPct}% complete</span>
        </div>
        <div class="flex flex-col gap-2">
          ${uniqueFocus.length > 0 ? uniqueFocus.map((task) => renderFocusCard(task, allTags)).join("") : `<p class="dashboard-empty">No tasks for today. Enjoy your day!</p>`}
          ${overdueCount > 0 ? `<p class="dashboard-overdue-banner">${overdueCount} overdue task${overdueCount > 1 ? "s" : ""} need attention</p>` : ""}
        </div>
      </section>

      <!-- Section 2: Quick Actions -->
      <section class="dashboard-section" aria-labelledby="dash-actions-title">
        <h2 id="dash-actions-title" class="dashboard-section-title">Quick Actions</h2>
        <div class="dashboard-actions">
          <button class="dashboard-action-btn" data-dash-new-task>
            <svg class="h-4 w-4" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M8 3V13M3 8H13" stroke-width="1.5" stroke-linecap="round"/></svg>
            New Task
          </button>
          <button class="dashboard-action-btn" data-dash-quick-note>
            <svg class="h-4 w-4" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M3 4H13M3 8H10M3 12H7" stroke-width="1.5" stroke-linecap="round"/></svg>
            Quick Note
          </button>
          <button class="dashboard-action-btn" data-dash-review-overdue>
            <svg class="h-4 w-4" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke-width="1.5"/><path d="M8 5V8.5H10.5" stroke-width="1.5" stroke-linecap="round"/></svg>
            Review Overdue
          </button>
          <button class="dashboard-action-btn" data-dash-open-settings>
            <svg class="h-4 w-4" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M8 10C9.10457 10 10 9.10457 10 8C10 6.89543 9.10457 6 8 6C6.89543 6 6 6.89543 6 8C6 9.10457 6.89543 10 8 10Z" stroke-width="1.3"/><path d="M13.4 8C13.4 7.69 13.44 7.39 13.51 7.1L15.08 5.98C15.23 5.86 15.28 5.65 15.18 5.48L13.6 2.92C13.5 2.75 13.29 2.69 13.11 2.76L11.28 3.56C10.71 3.16 10.07 2.86 9.38 2.69L9.1 0.73C9.07 0.52 8.89 0.37 8.68 0.37H5.52C5.31 0.37 5.13 0.52 5.1 0.73L4.82 2.69C4.13 2.86 3.49 3.16 2.92 3.56L1.09 2.76C0.91 2.69 0.7 2.75 0.6 2.92L-1 5.48C-1.1 5.65 -1.05 5.86 -0.9 5.98L0.67 7.1C0.74 7.39 0.78 7.69 0.78 8C0.78 8.31 0.74 8.61 0.67 8.9L-0.9 10.02C-1.05 10.14 -1.1 10.35 -1 10.52L0.6 13.08C0.7 13.25 0.91 13.31 1.09 13.24L2.92 12.44C3.49 12.84 4.13 13.14 4.82 13.31L5.1 15.27C5.13 15.48 5.31 15.63 5.52 15.63H8.68C8.89 15.63 9.07 15.48 9.1 15.27L9.38 13.31C10.07 13.14 10.71 12.84 11.28 12.44L13.11 13.24C13.29 13.31 13.5 13.25 13.6 13.08L15.18 10.52C15.28 10.35 15.23 10.14 15.08 10.02L13.51 8.9C13.44 8.61 13.4 8.31 13.4 8Z" stroke-width="1.3"/></svg>
            Open Settings
          </button>
        </div>
      </section>

      <!-- Section 3: Upcoming Preview -->
      <section class="dashboard-section" aria-labelledby="dash-upcoming-title">
        <h2 id="dash-upcoming-title" class="dashboard-section-title">Upcoming</h2>
        <div class="flex flex-col gap-2">
          ${upcoming.length > 0 ? upcoming.map((task) => renderUpcomingCard(task, allTags)).join("") : `<p class="dashboard-empty">No upcoming tasks.</p>`}
        </div>
      </section>

      <!-- Section 4: Productivity Summary -->
      <section class="dashboard-section" aria-labelledby="dash-productivity-title">
        <h2 id="dash-productivity-title" class="dashboard-section-title">Productivity</h2>
        <div class="dashboard-productivity">
          <div class="dashboard-stat-card">
            <p class="dashboard-stat-label">Completed Today</p>
            <p class="dashboard-stat-value" id="dash-completed-today">${completedToday}</p>
          </div>
          <div class="dashboard-stat-card">
            <p class="dashboard-stat-label">Remaining Today</p>
            <p class="dashboard-stat-value" id="dash-remaining-today">${remainingToday}</p>
          </div>
          <div class="dashboard-stat-card">
            <p class="dashboard-stat-label">Overdue</p>
            <p class="dashboard-stat-value dashboard-stat-value--overdue" id="dash-overdue-count">${overdueCount}</p>
          </div>
          <div class="dashboard-stat-card">
            <p class="dashboard-stat-label">Current Streak</p>
            <p class="dashboard-stat-value" id="dash-streak">${streak} day${streak !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderFocusCard(
  task: import("../types/task").Task,
  allTags: import("../types/tag").Tag[]
): string {
  const overdue = isOverdue(task.dueDate) && !task.completed;
  const catColor = CAT_COLORS[task.category] || "var(--color-mute)";

  const tagBadges =
    task.tagIds && task.tagIds.length > 0
      ? task.tagIds
          .map((tagId) => {
            const tag = allTags.find((t) => t.id === tagId);
            return tag
              ? `<span class="tag-badge" style="color:${tag.color}"><span class="tag-dot" style="background:${tag.color}" aria-hidden="true"></span>${escapeHtml(tag.name)}</span>`
              : "";
          })
          .join("")
      : "";

  return `<div class="task-enter group stat-card flex items-start gap-3" data-id="${task.id}">
    <div class="priority-line min-h-[40px] self-stretch" style="background:${task.priority === "high" ? "var(--color-error)" : task.priority === "medium" ? "var(--color-warning)" : "var(--color-hairline-strong)"}"></div>
    <button class="mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border transition-colors border-hairline hover:border-hairline-strong" data-toggle="${task.id}" aria-label="Mark complete">
    </button>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="text-sm font-medium leading-5 text-ink">${escapeHtml(task.title)}</h3>
        <span class="cat-badge bg-canvas-soft" style="color:${catColor}"><span class="cat-dot" style="background:${catColor}" aria-hidden="true"></span>${CAT_NAMES[task.category] || task.category}</span>
        ${task.priority === "high" ? `<span class="cat-badge bg-error-soft text-error-deep">High</span>` : task.priority === "medium" ? `<span class="cat-badge bg-warning-soft text-warning-deep">Med</span>` : ""}
        ${tagBadges}
      </div>
      <div class="mt-1.5 flex items-center gap-3 text-xs text-mute">
        ${task.dueDate ? `<span class="${overdue ? "font-medium text-error" : ""}">${overdue ? "Overdue: " : ""}${formatDate(task.dueDate)}</span>` : ""}
      </div>
    </div>
    <div class="task-actions flex shrink-0 gap-0.5">
      <button data-edit="${task.id}" class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-mute transition-colors hover:bg-canvas-soft hover:text-ink" aria-label="Edit ${escapeHtml(task.title)}">
        <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M11.5 2.5L13.5 4.5L5.5 12.5L2.5 13.5L3.5 10.5L11.5 2.5Z" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
  </div>`;
}

function renderUpcomingCard(
  task: import("../types/task").Task,
  allTags: import("../types/tag").Tag[]
): string {
  const catColor = CAT_COLORS[task.category] || "var(--color-mute)";

  const tagBadges =
    task.tagIds && task.tagIds.length > 0
      ? task.tagIds
          .map((tagId) => {
            const tag = allTags.find((t) => t.id === tagId);
            return tag
              ? `<span class="tag-badge" style="color:${tag.color}"><span class="tag-dot" style="background:${tag.color}" aria-hidden="true"></span>${escapeHtml(tag.name)}</span>`
              : "";
          })
          .join("")
      : "";

  return `<div class="task-enter group stat-card flex items-start gap-3 cursor-pointer" data-id="${task.id}" data-edit="${task.id}" tabindex="0" role="button" aria-label="Edit ${escapeHtml(task.title)}">
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="text-sm font-medium leading-5 text-ink">${escapeHtml(task.title)}</h3>
        <span class="cat-badge bg-canvas-soft" style="color:${catColor}"><span class="cat-dot" style="background:${catColor}" aria-hidden="true"></span>${CAT_NAMES[task.category] || task.category}</span>
        ${tagBadges}
      </div>
      <div class="mt-1.5 flex items-center gap-3 text-xs text-mute">
        <span>${formatDate(task.dueDate)}</span>
      </div>
    </div>
  </div>`;
}
