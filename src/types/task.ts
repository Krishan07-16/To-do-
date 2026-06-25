export type Priority = "low" | "medium" | "high";

export type Category = "personal" | "work" | "shopping" | "health" | "other";

export type Filter = "all" | "today" | "upcoming" | "overdue" | "active" | "completed";

export type SortOption = "newest" | "oldest" | "priority" | "due-date";

export type RepeatType = "none" | "daily" | "weekdays" | "weekly" | "monthly" | "yearly" | "custom-days" | "custom-weeks";

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
  category: Category;
  completed: boolean;
  createdAt: number;
  repeatType: RepeatType;
  repeatInterval: number;
  repeatEndDate: string;
  lastCompleted: string;
  seriesId?: string;
  tagIds: string[];
  parentId: string | null;
}

export interface AppState {
  tasks: Task[];
  tags: import("./tag").Tag[];
  activeTagId: string | null;
  currentFilter: Filter;
  currentCategory: Category | "all";
  currentSort: SortOption;
  searchQuery: string;
  collapsedParentIds: string[];
  showDashboard: boolean;
}
