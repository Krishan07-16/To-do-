# Release Notes — v1.0.0

**Release Date:** 2026-06-25

---

## Todo v1.0 — A Client-Side Task Manager That Stays Out of Your Way

After a focused development cycle, Todo reaches its 1.0 release. This is a zero-dependency, single-page task manager built with Astro, vanilla TypeScript, and Tailwind CSS v4. Everything stays in your browser — no server, no accounts, no cloud.

---

## What's New Since v0.1.0

### Smart Views
Filter tasks by All, Today, Upcoming, Overdue, Active, and Completed. Each view shows relevant statistics — completion percentage when viewing Active, next due date when viewing Upcoming, oldest overdue when viewing Overdue. Per-view empty state illustrations make even zero tasks feel considered.

### Recurring Tasks
Set tasks to repeat daily, weekdays, weekly, monthly, yearly, or on a custom interval. Complete a recurring task and the next occurrence is generated automatically. Series-aware edit and delete dialogs let you choose whether to affect one occurrence, future occurrences, or the entire series. Repeat end dates are supported.

### Subtasks
Break tasks into smaller steps. Each subtask can be added inline, toggled independently, edited, or deleted. Parent tasks display a progress bar that fills as subtasks are completed. Collapse subtask lists with a single click to keep the view clean.

### Tags
Freeform tag creation on task creation and during inline editing. Eight-colour palette cycles automatically. Filter by tag from the sidebar. Tag badges render on task cards with matching colour dots.

### Settings Modal
Theme selection (System / Light / Dark), default view, and default sort preference. Data export downloads a complete JSON backup. Data import validates the schema before applying. Clear All Data resets the application with a confirmation dialog.

### Dark Mode
System-aware theme with flash prevention. CSS custom properties power both themes. All contrast ratios meet WCAG AA (body text: 7.8:1, muted text: 5.0:1). Dark overlay backgrounds, panel shadows, and toast surfaces are independently styled.

### Command Palette
Press `⌘K` (Mac) or `Ctrl+K` (Windows/Linux) to open the command palette. Navigate with arrow keys. Execute with Enter. Click any result. All actions — jumping to a view, opening settings, toggling the theme — are one command away.

### Keyboard Shortcuts
Full keyboard navigation: `N` for a new task, `/` to focus search, `Esc` to close overlays, clear search, or cancel edits, `?` for the shortcuts reference. One-key shortcuts disable when focus is inside an input to avoid typing conflicts.

### Accessibility
All four overlays (welcome, settings, command palette, help) now properly manage `aria-hidden`, include focus traps, and restore focus on close. Screen readers can access all modal content. A live region announces view changes. The `prefers-reduced-motion` media query disables all animations. Touch devices always show action buttons.

---

## Changelog Highlights

| Area | Change |
|---|---|
| A11Y | Dynamic aria-hidden toggling on all overlays |
| A11Y | Focus traps on command palette and help overlay |
| A11Y | Focus return to trigger element on overlay close |
| Render | Edit card input values preserved across re-renders |
| Edit | Custom repeat interval/unit fields show on select |
| Subtasks | Repeat controls removed from subtask edit cards |
| Code | escapeHtml centralised; duplicate implementations removed |
| CSS | Removed 4 unused classes and `strike-through` keyframes |

---

## Downloads

Todo is a static site. Clone the repository, install dependencies, and build:

```bash
git clone https://github.com/Krishan07-16/To-do-.git
cd todo
npm install
npm run build
```

Deploy the `dist/` directory to any static host.

**Live demo:** https://todo-app-five-green-62.vercel.app

---

## Contributors

- [Krishan07-16](https://github.com/Krishan07-16) — development, design, architecture

---

## Links

- [Repository](https://github.com/Krishan07-16/To-do-)
- [Issue Tracker](https://github.com/Krishan07-16/To-do-/issues)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
