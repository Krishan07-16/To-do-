# Contributing

Thank you for considering contributing to Todo. This is a small, focused project — a client-side task manager built with Astro, vanilla TypeScript, and Tailwind CSS v4. Every contribution should respect the project's scope and architectural decisions.

## Table of Contents

- [Development Setup](#development-setup)
- [Project Scope](#project-scope)
- [Coding Style](#coding-style)
- [Architecture Decisions](#architecture-decisions)
- [Branch Naming](#branch-naming)
- [Commit Message Conventions](#commit-message-conventions)
- [Pull Request Checklist](#pull-request-checklist)
- [Issue Reporting](#issue-reporting)

---

## Development Setup

### Prerequisites

- Node.js >= 22.12.0
- npm

### Steps

```bash
# Clone the repository
git clone https://github.com/your-username/todo.git
cd todo

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app opens at `http://localhost:4321`.

### Useful Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server with HMR |
| `npm run build` | Build for production to `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run astro check` | Run Astro type checking |

---

## Project Scope

This application is intentionally narrow. It is:

- A **client-side** task manager (no server, no database, no authentication)
- A **single-page** application (no router, no multi-page navigation)
- **Static** at build time (no SSR, no API routes)
- **Zero runtime dependencies** (vanilla TypeScript for interactivity)

**Out of scope:**

- Cloud sync or accounts
- Collaboration or sharing
- Calendar or Kanban views
- AI features
- Notifications or reminders
- Backend or API layers
- Mobile apps or PWA shell (for now)

If your contribution adds any of these, it will likely be declined. If you're unsure, open an issue first to discuss the idea.

---

## Coding Style

### TypeScript

- Use strict TypeScript with explicit types. Avoid `any` unless absolutely necessary.
- Prefer `const` over `let`. Never use `var`.
- Use arrow functions for closures; named functions for exports.
- Use template literals over string concatenation.
- Avoid classes. Use plain objects, functions, and modules.

### Naming

- **Variables and functions**: `camelCase`
- **Types and interfaces**: `PascalCase`
- **Files**: `kebab-case.ts`
- **CSS classes**: `kebab-case`
- **Custom data attributes**: `data-kebab-case`

### HTML and CSS

- Use semantic HTML elements (`<button>`, `<nav>`, `<main>`, `<fieldset>`, etc.).
- Use Tailwind utility classes for layout and spacing. Add custom CSS only when Tailwind cannot express the style.
- Use CSS custom properties for theme values. Never hardcode colors or spacing in component CSS.
- Prefer `rem` and `em` over `px` for typography.

### JavaScript DOM Patterns

- Use event delegation for lists and dynamic content.
- Query elements once during init; use `document.getElementById` over `querySelector` when possible.
- Use `requestAnimationFrame` for focus management after DOM changes.
- Avoid innerHTML with unsanitized user input. Always use `escapeHtml()` from `utils.ts`.

### Import Order

1. External packages (e.g., `astro`, `tailwindcss`)
2. Type imports (`import type { ... }`)
3. Internal modules (`./store`, `./task`, etc.)
4. Relative imports in alphabetical order

---

## Architecture Decisions

### Why Vanilla TypeScript?

No framework (React, Vue, Svelte) is used for interactivity. The app renders via Astro at build time, and all client-side behaviour is plain TypeScript. This keeps the bundle small (no framework runtime) and the architecture simple.

### Why Event Delegation?

The `render()` function replaces the entire task list innerHTML on every state change. Per-element event listeners would be lost after each render. Instead, a single delegated handler on `#task-list` handles all click events via `data-*` attributes.

### Why No State Management Library?

A lightweight pub/sub store (`store.ts`) manages state. It exposes `getState()`, `setState()`, and `subscribe()`. This is sufficient for a single-page app and avoids the complexity of Redux, Zustand, or similar tools.

### Why localStorage?

No server means no cloud persistence. localStorage is synchronous, simple, and sufficient for the expected data volume (hundreds of tasks, not thousands).

---

## Branch Naming

Use the following prefixes:

| Prefix | Purpose |
|---|---|
| `fix/` | Bug fixes |
| `feat/` | New features (must be in scope — see above) |
| `refactor/` | Code changes without functional impact |
| `docs/` | Documentation only |
| `chore/` | Build, CI, or tooling changes |
| `a11y/` | Accessibility improvements |

Examples: `fix/toggle-focus-scroll`, `feat/focus-mode`, `a11y/aria-live-region`

---

## Commit Message Conventions

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]
```

Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `a11y`, `perf`, `style`

Examples:

```
fix(render): preserve edit input values across re-render
a11y(overlay): add focus trap to command palette
feat(settings): add export and import for task data
docs(readme): add keyboard shortcuts table
```

The description should be in lowercase, imperative mood, and under 72 characters. The body explains what and why, not how.

---

## Pull Request Checklist

Before submitting a pull request:

- [ ] The code compiles without errors (`npm run build`)
- [ ] No new warnings are introduced
- [ ] The change does not increase the bundle size significantly
- [ ] New features include keyboard accessibility
- [ ] Dark mode is supported (if the change adds visual elements)
- [ ] Reduced motion is respected (if the change adds animations)
- [ ] All user-facing text is escaped with `escapeHtml()`
- [ ] The change follows existing patterns (event delegation, store pattern, etc.)
- [ ] Console.log, debugger statements, and commented-out code are removed
- [ ] The commit message follows Conventional Commits

---

## Issue Reporting

See the issue templates:

- [Bug Report](.github/ISSUE_TEMPLATE/bug_report.md)
- [Feature Request](.github/ISSUE_TEMPLATE/feature_request.md)

When reporting a bug, include:

1. Steps to reproduce
2. Expected behaviour
3. Actual behaviour
4. Browser and OS
5. Screenshot or screen recording (if applicable)
6. Any error messages from the browser console
