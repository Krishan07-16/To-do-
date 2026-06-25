# Screenshot Checklist

Recommendations for which screenshots to capture for each channel.

---

## README (GitHub)

| # | Screenshot | Composition | Notes |
|---|---|---|---|
| 1 | **Main View — All Tasks** | Full page in light mode. Stats cards at top, task list with sample tasks visible, sidebar showing Smart Views with count badges. | Hero screenshot — should show the app at its most complete. Capture at ~1280×900. |
| 2 | **Dark Mode** | Same view as #1 but with dark theme enabled. Show the sidebar, a task card with tag badges, the progress bar. | Capture in dark mode (Settings → Dark). Contrast should be visible. |
| 3 | **Command Palette Open** | Overlay centred on screen with `⌘K` activated. Show the search input focused with the 8 commands listed. Arrows should not be hovered. | Capture at ~1280×900. Blurred backdrop should be visible behind the palette. |
| 4 | **Inline Editing** | A task card in edit mode. Title input focused, description textarea visible, repeat select showing options, tag input with existing tags displayed. | Capture at ~1280×600. Show the edit card replacing the task card. |
| 5 | **Smart View — Today** | The Today view showing statistics (scheduled today, overdue/percentage, remaining). If sample data has a task due today, show it. | Capture at ~1280×600. Empty state may show if no tasks are due today. |
| 6 | **Subtasks Expanded** | A parent task with 2–3 subtasks visible, the progress bar partially filled, subtask chevron pointing down. | Capture at ~1280×500. Crop to show only the relevant task card. |
| 7 | **Settings Modal** | Settings overlay open showing all three sections (Appearance, Default View, Data). System theme radio selected. | Capture at ~1280×700. Overlay backdrop should be visible. |

### Optional

| # | Screenshot | Composition | Notes |
|---|---|---|---|
| 8 | **Mobile Viewport** | Mobile layout at 375×812 (iPhone). Show the collapsed top bar with hamburger menu, stats cards, and task list. | For the README mobile section. |
| 9 | **Mobile Sidebar Open** | The slide-in mobile sidebar with Smart Views, Categories, Tags, and Settings link visible. | For the README mobile section. |

---

## Product Hunt

| # | Screenshot | Composition | Notes |
|---|---|---|---|
| 1 | **Hero — Light Mode** | Full page, All Tasks view in light mode. Stats cards + task list + sidebar. | Primary gallery image — first thing people see. 16:9 ratio recommended (1280×720). |
| 2 | **Dark Mode Split** | Side-by-side or toggle comparison showing the same view in light and dark. | Demonstrates the theme system. Can be a GIF or split image. |
| 3 | **Command Palette** | The palette overlay with commands listed. Include the blurred backdrop for context. | Short demo GIF (3–5 seconds) showing ⌘K → type → navigate → execute is better here. |
| 4 | **Recurring Task Dialog** | The "Edit recurring task" dialog with three options (this, this+future, cancel). | Shows the series-aware interaction. |
| 5 | **Settings Panel** | Settings modal with theme radios visible. | Shows configuration surface. |

### Product Hunt Gallery Order

1. Hero (light mode, full page)
2. Dark mode
3. Command palette (GIF preferred)
4. Inline editing or subtasks
5. Settings

---

## Landing Page

| # | Screenshot | Composition | Notes |
|---|---|---|---|
| 1 | **Hero** | Full app in light mode at ~1400×850. Wide crop showing sidebar + main content. | For the hero section — should fill the width of the landing page container. |
| 2 | **Feature: Smart Views** | The sidebar Smart Views section (cropped). Show the active state on "Today" with the count badge. | Tight crop around the sidebar section. |
| 3 | **Feature: Recurring Tasks** | A task card with a "Weekdays" repeat badge, plus the recurring edit dialog. | Composition shot — two elements combined. |
| 4 | **Feature: Subtasks** | A parent task with subtasks expanded and the progress bar visible. | Tight crop around one task card. |
| 5 | **Feature: Dark Mode** | The app in dark mode, same angle as the hero. | For the dark mode feature section. |

---

## Technical Guidelines

| Parameter | Value |
|---|---|
| **Resolution** | 1280×720 minimum (16:9) for gallery images |
| **File format** | PNG for UI screenshots (no compression artefacts on text) |
| **File size** | Keep under 2 MB per image |
| **Browser** | Chrome or Safari at 100% zoom |
| **Frame** | No browser chrome (use browser dev tools to hide URL bar) |
| **Retina** | Capture at 2× if displaying at 1× on the page (e.g., capture at 2560×1440, display at 1280×720) |
| **Sample data** | Use the onboarding sample data for consistency |
| **Animations** | For GIFs: 10–15 fps, 800×450 max, loop once, under 5 MB |
| **Tooling** | Use CleanShot X (Mac), ShareX (Windows), or a browser extension |
