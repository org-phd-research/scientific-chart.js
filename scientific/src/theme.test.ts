import { describe, expect, it } from "vitest";
import { readDarkTheme, saveDarkTheme, THEME_STORAGE_KEY, readThemeColor, saveThemeColor, THEME_COLOR_STORAGE_KEY, THEME_COLORS } from "./theme";

describe("theme preference", () => {
  it("restores every workspace color independently of dark mode", () => {
    const values = new Map<string, string>();
    const storage = () => ({
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    });
    saveDarkTheme(true, storage);
    for (const color of THEME_COLORS) {
      saveThemeColor(color, storage);
      expect(values.get(THEME_COLOR_STORAGE_KEY)).toBe(color);
      expect(readThemeColor(storage)).toBe(color);
      expect(readDarkTheme(storage)).toBe(true);
    }
  });

  it("defaults to green for absent or invalid colors", () => {
    for (const value of [null, "invalid", "BLUE"]) {
      expect(readThemeColor(() => ({ getItem: () => value, setItem: () => {} }))).toBe("green");
    }
  });

  it("tolerates blocked color storage and failed reads or writes", () => {
    const blocked = () => { throw new Error("Storage blocked"); };
    const failing = () => ({
      getItem: (): string | null => { throw new Error("Read blocked"); },
      setItem: () => { throw new Error("Quota exceeded"); },
    });
    for (const storage of [blocked, failing]) {
      expect(readThemeColor(storage)).toBe("green");
      expect(() => saveThemeColor("purple", storage)).not.toThrow();
    }
  });
  it("restores both saved choices after a new read", () => {
    const values = new Map<string, string>();
    const storage = () => ({
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    });
    saveDarkTheme(true, storage);
    expect(values.get(THEME_STORAGE_KEY)).toBe("dark");
    expect(readDarkTheme(storage)).toBe(true);
    saveDarkTheme(false, storage);
    expect(values.get(THEME_STORAGE_KEY)).toBe("light");
    expect(readDarkTheme(storage)).toBe(false);
  });

  it("defaults to light for missing or invalid preferences", () => {
    for (const value of [null, "invalid"]) {
      expect(readDarkTheme(() => ({ getItem: () => value, setItem: () => {} }))).toBe(false);
    }
  });

  it("tolerates blocked storage access", () => {
    const blocked = () => { throw new Error("Storage blocked"); };
    expect(readDarkTheme(blocked)).toBe(false);
    expect(() => saveDarkTheme(true, blocked)).not.toThrow();
  });

  it("tolerates failed reads and writes", () => {
    const unavailable = () => ({
      getItem: (): string | null => { throw new Error("Read blocked"); },
      setItem: () => { throw new Error("Quota exceeded"); },
    });
    expect(readDarkTheme(unavailable)).toBe(false);
    expect(() => saveDarkTheme(true, unavailable)).not.toThrow();
  });
});