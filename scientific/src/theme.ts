export const THEME_STORAGE_KEY = "scientific-chart-theme";
export const THEME_COLOR_STORAGE_KEY = "scientific-chart-theme-color";
export const THEME_COLORS = ["green", "blue", "red", "yellow", "purple", "magenta"] as const;
export type ThemeColor = (typeof THEME_COLORS)[number];

export function isThemeColor(value: unknown): value is ThemeColor {
  return THEME_COLORS.some((color) => color === value);
}

type ThemeStorage = Pick<Storage, "getItem" | "setItem">;
type GetStorage = () => ThemeStorage;
const browserStorage: GetStorage = () => window.localStorage;

export function readThemeColor(getStorage: GetStorage = browserStorage): ThemeColor {
  try {
    const value = getStorage().getItem(THEME_COLOR_STORAGE_KEY);
    return isThemeColor(value) ? value : "green";
  } catch {
    return "green";
  }
}

export function saveThemeColor(color: ThemeColor, getStorage: GetStorage = browserStorage): void {
  try {
    getStorage().setItem(THEME_COLOR_STORAGE_KEY, color);
  } catch {
    // The color picker remains usable when browser storage is unavailable.
  }
}

export function readDarkTheme(getStorage: GetStorage = browserStorage): boolean {
  try {
    return getStorage().getItem(THEME_STORAGE_KEY) === "dark";
  } catch {
    return false;
  }
}

export function saveDarkTheme(dark: boolean, getStorage: GetStorage = browserStorage): void {
  try {
    getStorage().setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  } catch {
    // The in-memory theme still works if access is blocked or storage is full.
  }
}