import type { AppState, Category, Filter, SortOption } from "../types/task";

type Listener = () => void;

let state: AppState = {
  tasks: [],
  tags: [],
  activeTagId: null,
  currentFilter: "all" as Filter,
  currentCategory: "all" as Category | "all",
  currentSort: "newest" as SortOption,
  searchQuery: "",
  collapsedParentIds: [],
  showDashboard: false,
};

const listeners = new Set<Listener>();

export function getState(): AppState {
  return state;
}

export function setState(partial: Partial<AppState>): void {
  state = { ...state, ...partial };
  listeners.forEach((l) => l());
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
