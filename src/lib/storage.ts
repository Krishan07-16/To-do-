import type { Task } from "../types/task";
import type { Tag } from "../types/tag";
import { STORAGE_KEY, TAG_STORAGE_KEY, COLLAPSED_STORAGE_KEY } from "./constants";
import { scheduleBackup } from "./backups";

export function loadTasks(): Task[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  scheduleBackup();
}

export function loadTags(): Tag[] {
  try {
    const data = localStorage.getItem(TAG_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveTags(tags: Tag[]): void {
  localStorage.setItem(TAG_STORAGE_KEY, JSON.stringify(tags));
  scheduleBackup();
}

export function loadCollapsed(): string[] {
  try {
    const data = localStorage.getItem(COLLAPSED_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveCollapsed(ids: string[]): void {
  localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(ids));
}
