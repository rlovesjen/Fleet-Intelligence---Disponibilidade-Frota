export type PageId =
  | "overview"
  | "fleet"
  | "analytics"
  | "updates-reports"
  | "settings";

export type ThemeMode = "light" | "dark";

export interface NavItemConfig {
  id: PageId;
  label: string;
  description: string;
  badge?: string;
}
