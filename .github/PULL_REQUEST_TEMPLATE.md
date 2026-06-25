## Description

Please provide a summary of the change and which issue it fixes. Include relevant motivation and context.

Fixes #(issue)

## Type of Change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Refactor (code change that improves structure without changing behaviour)
- [ ] Accessibility (improvement to screen reader, keyboard, or contrast)
- [ ] Documentation (README, changelog, comments)
- [ ] Chore (build, CI, tooling)

## Checklist

- [ ] The code compiles without errors (`npm run build`)
- [ ] No new warnings are introduced
- [ ] Change does not significantly increase bundle size
- [ ] New features include keyboard accessibility
- [ ] Dark mode is supported (if visual elements were added or changed)
- [ ] `prefers-reduced-motion` is respected (if animations were added)
- [ ] All user-facing text is escaped with `escapeHtml()` from `utils.ts`
- [ ] The change follows existing patterns (event delegation, store, data-\* attributes)
- [ ] Console.log, debugger statements, and commented-out code are removed
- [ ] Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)

## Screenshots

If the change affects the UI, include before/after screenshots.

**Before:**

**After:**

## Testing

Describe how you tested the change.

- [ ] Tested in light mode
- [ ] Tested in dark mode
- [ ] Tested with keyboard navigation
- [ ] Tested on mobile viewport

## Additional Notes

Any additional information that would help reviewers understand the change.
