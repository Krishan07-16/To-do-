# Subtasks Implementation Specification (v1 — Reduced Scope)

## Overview
Add single-level subtasks to tasks using a flat `parentId` data model. No nesting, no reordering, no drag-and-drop.

---

## Data Model

### Task Type (`src/types/task.ts`)
- `parentId: string | null` — **already exists**, no changes needed
- Subtasks cannot have children (enforced in UI selector)
- Children ordered by `createdAt` ascending — no `sortOrder` field
- Flat storage: all tasks in single `tasks` array

### AppState (`src/types/task.ts`)
- Add `collapsedParentIds: string[]` to `AppState` interface (runtime already uses it, type is missing)

---

## Core Features (Implement)

### 1. Parent Progress Indicator
- Show a thin progress bar inside each parent task row when it has subtasks
- Formula: `completedSubtasks / totalSubtasks`
- Position: between priority line and checkbox, or as a compact inline bar beneath the title
- Hide when parent has no subtasks or only one subtask (no progress to show)

### 2. Collapse/Expand Subtasks
- Chevron/arrow icon on parent tasks that have subtasks
- Click toggles `collapsedParentIds` in store + localStorage
- Default: expanded
- Already exists: `toggleCollapse()`, `isParentCollapsed()`, `loadCollapsed()`, `saveCollapsed()`

### 3. Parent/Subtask Rendering (`src/lib/task.ts` — `render()`)
Modify the render loop:

**Parent task row additions:**
- Collapse chevron button (left side) when subtasks exist
- Subtask count badge (e.g. "2 subs") when collapsed
- Progress indicator bar

**Subtask list rendering (after each parent):**
- After a parent task row, render its subtasks in a nested container
- Indent 16px from the left
- Subtask uses the same task row template with differences:
  - No category badge
  - No priority line (or thinner)
  - Muted text color (`colors.body`)
  - Smaller font size
  - Inline "Add subtask" input at the bottom of the subtask list

### 4. Add Subtask
- "+" button at the bottom of the subtask list, or as a small inline button on the parent row
- Click reveals an inline text input
- Enter saves, Escape cancels
- Already exists: `addSubtask()`, `startAddSubtask()`, `cancelAddSubtask()`, `saveAddSubtask()`

### 5. Edit Subtask
- Click subtask title → inline edit (same as parent edit)
- Already exists: `editTask()` / `startEdit()` / `saveEdit()` — works generically on any task ID

### 6. Delete Subtask
- Hover subtask → delete icon (same as parent)
- Uses existing `deleteTask()` / `performDelete()` with toast undo

### 7. Complete Subtask
- Checkbox on each subtask
- Uses existing `toggleSubtask()` (sets `completed` on subtask, does NOT generate recurrence)
- Parent progress bar updates automatically on next render

### 8. Parent Task Selector in Task Form (`src/components/TaskForm.astro` + `addTask()`)
- Add a `<select id="task-parent">` dropdown to the task form
- Options: "No parent" (default) + all non-completed parent tasks (tasks with `parentId: null` and `completed: false`)
- Populate dynamically in `render()` or on form open
- `addTask()` reads the value and sets `parentId` on creation

### 9. Event Handler Updates (`handleTaskListClick`)
- Add handlers for `[data-toggle]` on subtasks → `toggleSubtask()`
- Add handlers for `[data-collapse]` → `toggleCollapse()`
- Add handlers for `[data-add-subtask]` → `startAddSubtask()`
- Add handlers for `[data-subtask-save]` → `saveAddSubtask()`
- Add handlers for `[data-subtask-cancel]` → `cancelAddSubtask()`

### 10. Compatibility
- **Smart Views**: Subtasks render under their parent in any filtered list. Parents that lose all visible subtasks due to filtering still render with their remaining subtasks. Subtasks themselves are not filtered independently.
- **Tags**: Subtasks inherit parent's `tagIds` on creation (already done in `addSubtask()`). Subtask rows do NOT render tag badges.
- **Recurring Tasks**: When a recurring parent task completes and generates the next occurrence, subtasks are NOT duplicated. Only the parent repeats. Subtasks do not repeat independently.

---

## Non-Features (Explicitly Excluded)
- Drag and drop
- Reordering (manual or keyboard)
- Indent/outdent
- Unlimited nesting (max depth = 1)
- Tree keyboard navigation
- Swipe gestures
- Fractional sort ordering
- Virtualization
- Ghost parents
- Breadcrumb search
- Tree ARIA roles (use standard list semantics)
- Multi-level hierarchy
- Subtask due dates/priorities/categories (inherited from parent, always "low" priority)

---

## Files to Modify

| File | Changes |
|---|---|
| `src/types/task.ts` | Add `collapsedParentIds: string[]` to `AppState` |
| `src/lib/task.ts` | Modify `render()` to include subtask list after each parent; add subtask row rendering; update `handleTaskListClick` for subtask events; update `getFilteredTasks()` documentation |
| `src/components/TaskForm.astro` | Add parent task selector `<select>` element |
| `src/styles/global.css` | Add CSS for: progress indicator bar, subtask indent container, collapse chevron, subtask row variant, "add subtask" inline input |

---

## Design Language
- Follow existing DESIGN.md tokens
- Subtask indent: `16px` (`spacing.md`)
- Subtask row: no category badge, no priority line, title in `colors.body` (muted), `font-size: 13px`
- Progress indicator: `6px` height pill bar, `colors.primary` fill, `colors.canvas-soft-2` track — same as main progress bar
- Collapse chevron: `18x18px` icon button, rotates `-90deg` when collapsed
- "Add subtask" input: `form-input-sm` variant (32px height)
- Parent selector: standard `form-input` dropdown, placed before the tag input in the form
