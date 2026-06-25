import type { Category, Priority, RepeatType } from "../types/task";

export const STORAGE_KEY = "todo-app-tasks";

export const TAG_STORAGE_KEY = "todo-app-tags";

export const COLLAPSED_STORAGE_KEY = "todo-app-collapsed";

export const SETTINGS_STORAGE_KEY = "todo-app-settings";

export const ONBOARDING_KEY = "todo-app-onboarded";
export const STATS_STORAGE_KEY = "todo-app-stats";
export const BACKUPS_STORAGE_KEY = "todo-app-backups";

export const TAG_PALETTE = [
  "var(--color-tag-blue)",
  "var(--color-tag-purple)",
  "var(--color-tag-green)",
  "var(--color-tag-orange)",
  "var(--color-tag-pink)",
  "var(--color-tag-teal)",
  "var(--color-tag-red)",
  "var(--color-tag-yellow)",
];

export function getTagColor(index: number): string {
  return TAG_PALETTE[index % TAG_PALETTE.length];
}

export const PRIORITY_WEIGHT: Record<Priority, number> = { high: 3, medium: 2, low: 1 };

export const CAT_COLORS: Record<string, string> = {
  personal: "var(--color-cat-personal)",
  work: "var(--color-cat-work)",
  shopping: "var(--color-cat-shopping)",
  health: "var(--color-cat-health)",
  other: "var(--color-cat-other)",
};

export const CAT_NAMES: Record<string, string> = {
  personal: "Personal",
  work: "Work",
  shopping: "Shopping",
  health: "Health",
  other: "Other",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: "High",
  medium: "Med",
  low: "Low",
};

export const REPEAT_LABELS: Record<RepeatType, string> = {
  none: "None",
  daily: "Daily",
  weekdays: "Weekdays",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
  "custom-days": "Custom",
  "custom-weeks": "Custom",
};
