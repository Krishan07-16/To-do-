<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://via.placeholder.com/160x160/171717/ededed?text=T">
    <img alt="Todo" src="https://via.placeholder.com/160x160/ffffff/171717?text=T" width="160">
  </picture>
</p>

<h1 align="center">Todo</h1>

<p align="center">
  <strong>A client-side task manager with Smart Views, recurring tasks, subtasks, tags, dark mode, and a command palette — all in a single static page.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#keyboard-shortcuts">Keyboard Shortcuts</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

<p align="center">
  <a href="https://todo-app-five-green-62.vercel.app">Live Demo</a>
</p>

---

## Features

**Smart Views** — Filter tasks by All, Today, Upcoming, Overdue, Active, or Completed with a single click. Each view shows relevant statistics and progress.

**Recurring Tasks** — Set tasks to repeat daily, weekdays, weekly, monthly, yearly, or on a custom interval. Completing a recurring task automatically creates the next occurrence.

**Subtasks** — Break tasks into steps with inline add/edit/delete. Parent tasks show a progress bar as subtasks are completed. Collapse subtask lists to keep the view clean.

**Tags & Categories** — Organise tasks with color-coded categories (Personal, Work, Shopping, Health, Other) and freeform custom tags. Filter by any tag from the sidebar.

**Dark Mode** — System-aware theme with light, dark, and automatic modes. Dark mode uses WCAG AA contrast ratios (7.8:1 body text). Flash-free on page load.

**Command Palette** — Press `⌘K` (Mac) or `Ctrl+K` (Windows/Linux) to open the command palette. Search and execute commands without touching the mouse.

**Keyboard Shortcuts** — Full keyboard navigation: `N` for new task, `/` to search, `?` for the shortcuts reference, `Esc` to close overlays, `⌘Enter` to save edits.

**Data Portability** — Export all tasks, tags, and settings as a JSON file. Import data from a previous backup. Full client-side storage with no server dependency.

**Inline Editing** — Edit task title, description, priority, due date, tags, and repeat schedule directly in the task list — no modal dialogs.

---

## Screenshots

> *Capture the following screens for the README:*
>
> 1. **Main view** — The All Tasks view with sample tasks, stats cards, and sidebar.
> 2. **Dark mode** — The same view with dark theme enabled.
> 3. **Command palette** — The command palette overlay showing available commands.
> 4. **Help overlay** — The keyboard shortcuts reference overlay.
> 5. **Inline editing** — A task in inline edit mode with expanded fields.
> 6. **Smart View** — The "Today" smart view showing focused content.
> 7. **Settings** — The settings modal with theme, default view, and data sections.

---

## Getting Started

### Prerequisites

- Node.js >= 22.12.0
- npm

### Installation

```bash
git clone https://github.com/your-username/todo.git
cd todo
npm install
```

### Development

```bash
npm run dev
```

Opens at `http://localhost:4321`. The development server includes hot module replacement.

### Production Build

```bash
npm run build
```

Outputs a fully static site to `dist/`. Deploy the `dist/` directory to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages, etc.).

### Preview Build

```bash
npm run preview
```

Serves the production build locally for verification.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `N` | New task |
| `/` | Focus search |
| `⌘K` / `Ctrl+K` | Open command palette |
| `⌘Enter` / `Ctrl+Enter` | Save inline edit |
| `Esc` | Close overlay / clear search / cancel edit |
| `?` | Show/hide keyboard shortcuts |
| `↑` / `↓` | Navigate command palette items |
| `Enter` | Execute selected command |

> One-key shortcuts (`N`, `/`, `?`) are disabled when focus is inside an input, textarea, or select element to avoid conflicts with typing.

---

## Settings

| Setting | Options | Default |
|---|---|---|
| Theme | System, Light, Dark | System |
| Default View | All Tasks, Today, Upcoming, Active | All Tasks |
| Default Sort | Newest, Oldest, Priority, Due Date | Newest |

Data management:
- **Export** — Downloads all data as a JSON file.
- **Import** — Restores data from a previously exported JSON file.
- **Clear All** — Permanently deletes all tasks, tags, and settings. Shows a confirmation dialog.

---

## Dark Mode

The dark mode implementation uses CSS custom properties scoped to `[data-theme="dark"]`. On page load, an inline script in `<head>` reads the saved preference before the page renders to prevent a flash of incorrect theme.

**Contrast ratios (dark mode):**

- Body text (`#a1a1a1` on `#141414`) — **7.8:1** (AAA)
- Muted text (`#808080` on `#141414`) — **5.0:1** (AA)

All interactive elements (buttons, links, inputs) maintain WCAG AA contrast in both themes.

---

## Architecture

```
src/
├── components/          # Astro components (presentation only)
│   ├── EmptyState.astro
│   ├── MobileSidebar.astro
│   ├── Sidebar.astro
│   ├── StatsCards.astro
│   ├── TaskForm.astro
│   ├── TaskList.astro
│   └── Toolbar.astro
├── layouts/
│   └── Layout.astro     # HTML shell, font loading, flash-prevention script
├── lib/                 # Application logic (vanilla TypeScript)
│   ├── constants.ts     # Colour palette, labels, storage keys
│   ├── index.ts         # Boot sequence — loads data, wires events
│   ├── keyboard.ts      # Keyboard shortcuts, command palette, help overlay
│   ├── settings.ts      # Settings modal, theme, import/export/clear
│   ├── storage.ts       # localStorage read/write with error handling
│   ├── store.ts         # Simple pub/sub state management
│   ├── task.ts          # Task CRUD, render, filtering, sorting, editing
│   └── utils.ts         # Date formatting, HTML escaping, ID generation
├── pages/
│   └── index.astro      # Single page — all HTML lives here
├── styles/
│   └── global.css       # Tailwind v4 entry point, custom CSS, dark mode
└── types/               # TypeScript type definitions
    ├── settings.ts
    ├── tag.ts
    └── task.ts
```

### Design Decisions

- **Zero runtime dependencies.** The app uses Astro for build-time templating and Tailwind CSS v4 for styling. All interactivity is vanilla TypeScript.
- **Single-page static.** No router, no server, no build-time data fetching. The entire app is a single HTML page with client-side JavaScript.
- **Event delegation.** The task list uses a single click handler rather than per-element listeners, keeping the bundle small and avoiding stale references after re-renders.
- **localStorage persistence.** All data lives in the browser's localStorage. No accounts, no cloud sync, no network requests.
- **Feature detection.** Every overlay, dialog, and toast checks for element existence before acting — the app degrades gracefully if DOM elements are missing.

---

## Accessibility

- All interactive elements have visible focus indicators (`:focus-visible`).
- Overlays use `aria-modal="true"`, `role="dialog"`, and dynamic `aria-hidden` toggling.
- Settings modal, command palette, and help overlay include focus traps.
- Keyboard navigation is supported for all major actions.
- A live region (`#view-announce`) announces filter changes to screen readers.
- All icons use `aria-hidden="true"` with text labels where needed.
- Touch devices always show action buttons (no hover-only visibility).
- `prefers-reduced-motion` disables all animations.
- Semantic HTML structure with `role` attributes where necessary.

---

## Project Structure

```
todo/
├── public/
│   ├── favicon.ico
│   └── favicon.svg
├── src/
│   ├── components/
│   ├── layouts/
│   ├── lib/
│   ├── pages/
│   ├── styles/
│   └── types/
├── astro.config.mjs
├── package.json
├── tsconfig.json
└── .gitignore
```

---

## Roadmap

### v1.0 — Current Release
- Core task CRUD with Smart Views
- Recurring tasks with series management
- Subtasks with progress tracking
- Tags and categories
- Settings with export/import/clear
- Dark mode (system-aware)
- Command palette and keyboard shortcuts
- Accessibility and WCAG AA compliance
- Static-site architecture with zero runtime dependencies

### Future
- **Drag-and-drop reordering** — Priority and sort within views
- **Search improvements** — Fuzzy matching and saved searches
- **Focus mode** — Distraction-free writing view
- **Custom themes** — User-defined accent colours and fonts
- **Offline service worker** — Full PWA support
- **Calendar view** — Visual grid of tasks by due date

---

## Contributing

Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## License

MIT — see [LICENSE](LICENSE) for details.
