import type { Filter, SortOption } from "./task";

export interface Settings {
  theme: "system" | "light" | "dark";
  defaultView: Filter;
  defaultSort: SortOption;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  defaultView: "all",
  defaultSort: "newest",
};
