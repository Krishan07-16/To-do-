# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2026-06-25

### Added

#### Smart Views
- Filter tasks by All, Today, Upcoming, Overdue, Active, and Completed
- Sidebar with count badges for each view
- Top-bar filter pill row for quick switching between All, Active, and Completed
- Per-view statistics cards showing relevant metrics (scheduled today, completion %, next due, oldest overdue)
- Empty state illustrations for each smart view

#### Tags
- Freeform tag creation from task form and inline edit mode
- Sidebar tag list with colour-coded dots
- Filter tasks by a specific tag
- Tag badge display on task cards
- Tag removal during inline editing
- 8-colour palette that cycles for new tags

#### Recurring Tasks
- Repeat types: Daily, Weekdays, Weekly, Monthly, Yearly, Custom (N days, N weeks)
- Auto-generation of next occurrence on completion
- Series ID tracking for related recurring tasks
- Series-aware edit dialog: "Edit only this" / "Edit this and future occurrences"
- Series-aware delete dialog: "Delete only this" / "Delete this and future" / "Delete entire series"
- Repeat label display on task cards
- End date support for limiting recurring series

#### Subtasks
- Add subtasks to any parent task
- Inline subtask add form (no modal)
- Subtask completion tracking
- Subtask progress bar on parent task cards
- Collapse/expand subtask lists
- Subtask count badge on collapsed parents
- Full CRUD: add, edit, delete, toggle completion
- Subtask inline editing with all parent-task fields

#### Settings
- Settings modal with keyboard-accessible radio groups
- Theme selection: System, Light, Dark
- Default view and default sort preferences
- Data export as JSON file
- Data import with schema validation and confirmation dialog
- Clear all data with confirmation and app reset
- Settings persistence across sessions
- Focus trap inside the settings modal

#### Dark Mode
- CSS custom property overrides via `[data-theme="dark"]`
- System-aware theme detection (`prefers-color-scheme`)
- Flash-prevention inline script in `<head>`
- WCAG AA contrast ratios in both themes (body 7.8:1, muted 5.0:1)
- Dark-adapted overlay backgrounds, panel shadows, toast surfaces, and filter buttons
- Re-verified contrast for all interactive elements

#### Command Palette
- `⌘K` / `Ctrl+K` to open
- 8 built-in commands: Search Tasks, Jump to Today/Upcoming/Overdue/Active/Completed, Open Settings, Toggle Theme
- Substring matching on command label and description
- Keyboard navigation with arrow keys
- Mouse click support on results
- Backdrop click to close
- Focus trap to keep keyboard users inside the palette

#### Help Overlay
- `?` key to open/close
- Visual reference for all keyboard shortcuts
- Backdrop click to close
- Focus management on open and close
- Dark mode styling

#### Accessibility
- Dynamic `aria-hidden` toggling on all overlays (screen reader access to modal content)
- Focus traps on settings modal, command palette, and help overlay
- Focus return to trigger element on overlay close
- `aria-modal="true"` and `role="dialog"` on all overlays
- `aria-live="polite"` region for view announcements
- `role="alert"` and `aria-live="assertive"` on toast notifications
- Semantic heading hierarchy
- Visible `:focus-visible` outlines on all interactive elements
- `prefers-reduced-motion` support (disables all animations)
- Touch-device hover detection (action buttons always visible on touch)
- Screen-reader-only utility class
- Proper labels on all interactive elements

### Changed

- **Inline editing preserves unsaved input across re-renders** — Editing a task no longer loses typed changes when other actions trigger a render (search, filter change, sort change).
- **Edit card custom repeat** — The "Custom..." repeat option now dynamically shows interval/unit fields when selected during editing.
- **Subtask edit simplification** — Repeat controls removed from subtask edit cards (subtasks inherit parent repeat behaviour).
- **`escapeHtml` deduplication** — Centralised in `utils.ts`; removed duplicate implementations from `settings.ts` and `keyboard.ts`.
- **CSS cleanup** — Removed unused classes: `.task-exit`, `.checkbox-bg`, `.task-completing h3`, `.recur-dialog-overlay`, unused `strike-through` keyframes.

### Fixed

- **Settings overlay `aria-hidden`** — Now toggles to `"false"` when visible (screen readers could not access settings content).
- **Command palette `aria-hidden`** — Same fix applied.
- **Help overlay `aria-hidden`** — Same fix applied.
- **Welcome overlay `aria-hidden`** — Same fix applied.
- **Missing Tab focus traps** — Command palette and help overlay now trap keyboard focus; previously Tab could leave the overlay and reach background page elements.
- **Missing focus return** — Command palette and help overlay now restore keyboard focus to the element that opened them.
- **Toast overlay contrast in dark mode** — Toast surfaces use translucent glass styling with sufficient contrast.
- **Filter button active shadows in dark mode** — Overridden with appropriate white-tinted shadow.

### Performance

- Render cycle preserves edit state instead of reconstructing from task data.
- Event delegation on task list reduces per-element listener overhead.
- Debounced announcement timer for view changes.

### Security

- All user-generated content is HTML-escaped before rendering (title, description, tag names).
- JSON.parse wrapped in try/catch for all localStorage reads.
- Import file validation checks schema structure before applying data.

## [0.1.0] — 2026-06-10

### Added
- Initial project scaffold with Astro and Tailwind CSS v4
- Basic task CRUD with localStorage persistence
- Priority levels (Low, Medium, High)
- Due date support
- Category system (Personal, Work, Shopping, Health, Other)
- Task filtering and sorting
- Statistics dashboard with progress bar
- Responsive layout with sidebar and mobile menu
- Onboarding welcome panel with sample data

[1.0.0]: https://github.com/Krishan07-16/To-do-/releases/tag/v1.0.0
[0.1.0]: https://github.com/Krishan07-16/To-do-/releases/tag/v0.1.0
