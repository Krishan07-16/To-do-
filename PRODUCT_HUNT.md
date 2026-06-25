# Product Hunt Launch Draft

---

## Tagline

**A clean, keyboard-first task manager that lives entirely in your browser.** No server, no accounts, no distractions.

---

## Short Description

Todo is a client-side task manager with smart views, recurring tasks, subtasks, tags, dark mode, and a command palette. Built with Astro and vanilla TypeScript. Zero runtime dependencies. Everything stays in localStorage — your data never touches a server.

---

## Long Description

Todo is a deliberately focused task manager. It doesn't ask you to create an account, doesn't sync to the cloud, and doesn't sell you a subscription. Open the page, start adding tasks, and your data stays in your browser.

**Why another todo app?**

Most task managers fall into one of two categories: too simple (plain lists with no structure) or too complex (project management suites with learning curves). Todo sits in the middle — it gives you smart views, recurring tasks, subtasks, and tags without requiring a tutorial or a login.

**What makes it different?**

- **Keyboard-first.** Press `⌘K` for the command palette, `N` for a new task, `/` to search, `?` for the shortcut reference. You rarely need the mouse.
- **Zero runtime dependencies.** The interactive layer is vanilla TypeScript. No React, no Vue, no Svelte. The production build is a handful of static files.
- **Dark mode that actually works.** System-aware, flash-free on load, WCAG AA contrast in both themes. Dark overlay backgrounds, panel shadows, and toast surfaces are independently styled.
- **Series-aware recurring tasks.** Edit or delete a single occurrence, all future occurrences, or the entire series. The dialogs ask before acting.
- **Inline editing.** Click the edit icon on any task and modify title, description, priority, due date, tags, and repeat schedule directly in the task list — no modal dialog, no page transition.
- **Data you control.** Export a complete JSON backup. Import it later. Clear everything with a single button. No vendor lock-in.

**Technology**

Built with Astro for build-time templating, Tailwind CSS v4 for styling, and plain TypeScript for interactivity. The entire application is a single static HTML page. Deploy it to Vercel, Netlify, GitHub Pages, or any static host.

---

## First Comment

Hi Product Hunt! 👋

Todo started as a personal project — I wanted a task manager that was fast, keyboard-accessible, and didn't require an account. Most options were either too simple or too bloated, so I built my own.

It uses Astro for the static shell, Tailwind CSS v4 for styling, and vanilla TypeScript for all interactivity. There are zero runtime dependencies — no React, no Vue, no Svelte. The entire app is a single HTML page with client-side JavaScript. Your data stays in localStorage and never touches a server.

What started as a simple CRUD app grew into something I actually use daily. Smart views for filtering, recurring tasks that respect time zones, subtasks with progress tracking, and a command palette that means I rarely touch the mouse.

The source code is open (MIT), the demo is live, and I'd love your feedback. What's your daily driver for task management, and what does it get wrong that you wish it got right?

---

## FAQ

### Does this require an account or login?

No. There is no server, no database, and no authentication. Everything runs in your browser and persists to localStorage.

### Where is my data stored?

In your browser's localStorage. It never leaves your machine. Export a JSON backup if you want to transfer data between browsers or devices.

### Is there cloud sync?

Not in v1.0, and likely never. The app is intentionally client-side. If you need cross-device sync, export and import your data manually.

### Can I use this offline?

The app is a static site — once loaded, it works without a network connection as long as the page stays open. A full offline PWA (service worker) is on the roadmap but not yet implemented.

### How do I back up my data?

Open Settings → Export Data. This downloads a JSON file containing all your tasks, tags, and settings. To restore, use Settings → Import Data.

### Is there a mobile app?

No. The website is fully responsive and works on mobile browsers. A standalone mobile app is not planned.

### What browsers are supported?

Modern versions of Chrome, Firefox, Safari, and Edge. The app uses CSS custom properties, `backdrop-filter`, and ES2020 features.

### Can I self-host?

Yes. Clone the repository, run `npm install && npm run build`, and deploy the `dist/` directory to any static host. Vercel is recommended but not required.

### Is this open source?

Yes. The source is available on GitHub under the MIT license.

### How do I contribute?

See the contributing guidelines at CONTRIBUTING.md. Bug reports and thoughtful feature requests are welcome.

### Will there be a calendar view? Kanban? AI features?

None of those are planned. This project intentionally stays focused on being a simple, fast task manager. The roadmap includes drag-and-drop reordering, a focus mode, and limited PWA support.
