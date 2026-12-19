export const THEME_STORAGE_KEY = "scientific-chart-theme";

type ThemeStorage = Pick<Storage, "getItem" | "setItem">;
type GetStorage = () => ThemeStorage;
const browserStorage: GetStorage = () => window.localStorage;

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