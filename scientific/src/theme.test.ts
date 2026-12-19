import { describe, expect, it } from "vitest";
import { readDarkTheme, saveDarkTheme, THEME_STORAGE_KEY } from "./theme";

describe("theme preference", () => {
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