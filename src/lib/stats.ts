import { STATS_STORAGE_KEY } from "./constants";
import { getTodayStr } from "./utils";
import { getState } from "./store";
import { scheduleBackup } from "./backups";

interface Stats {
  completionDates: string[];
}

function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : { completionDates: [] };
  } catch {
    return { completionDates: [] };
  }
}

function saveStats(stats: Stats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch { /* quota exceeded */ }
}

export function recordCompletion(dateStr: string): void {
  const stats = loadStats();
  if (!stats.completionDates.includes(dateStr)) {
    stats.completionDates.push(dateStr);
    saveStats(stats);
    scheduleBackup();
  }
}

export function removeCompletionIfEmpty(dateStr: string): void {
  const { tasks } = getState();
  const hasCompleted = tasks.some(
    (t) => t.completed && t.lastCompleted === dateStr
  );
  if (!hasCompleted) {
    const stats = loadStats();
    stats.completionDates = stats.completionDates.filter((d) => d !== dateStr);
    saveStats(stats);
    scheduleBackup();
  }
}

export function calculateStreak(): number {
  const stats = loadStats();
  const dates = new Set(stats.completionDates);
  if (dates.size === 0) return 0;

  let streak = 0;
  const d = new Date();

  for (let i = 0; i < 366; i++) {
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (dates.has(dateStr)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}
