// Checks the values that CLAUDE.md lists as duplicated across Rust and
// TypeScript. Nothing else enforces them, so this test reads the Rust sources
// and tauri.conf.json as text and compares them with the TypeScript constants.
import { describe, expect, it } from "vitest";

import libRs from "../../src-tauri/src/lib.rs?raw";
import menuActionsRs from "../../src-tauri/src/menu_actions.rs?raw";
import tauriConf from "../../src-tauri/tauri.conf.json";
import { APP_MODE, APP_MODE_CHANGED_EVENT, APP_MODE_REQUEST_EVENT } from "@/constants/app-mode";
import { APP_MENU_EVENT, MENU_COMMAND, TRAY_SHOW_REQUEST_EVENT } from "@/constants/menu";
import {
  FADE_OUT_MS,
  WINDOW_HEIGHT,
  WINDOW_HIDE_REQUESTED_EVENT,
  WINDOW_SHOWN_EVENT,
  WINDOW_WIDTH,
} from "@/constants/window";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Reads `const NAME: &str = "value";`. Throws if missing, so a Rust rename fails loudly. */
function rustStr(source: string, name: string): string {
  const match = new RegExp(`const ${name}: &str = "([^"]*)";`).exec(source);
  if (!match) throw new Error(`Rust string constant ${name} not found`);
  return match[1];
}

/** Reads `const NAME: u64 = 220;` or `const NAME: f64 = 280.0;`. */
function rustNum(source: string, name: string): number {
  const match = new RegExp(`const ${name}: [uif]\\d+ = ([\\d_.]+);`).exec(source);
  if (!match) throw new Error(`Rust numeric constant ${name} not found`);
  return Number(match[1].replaceAll("_", ""));
}

/** Returns the body of `fn name(...) ... { ... }` up to its closing brace at the same indent. */
function rustFnBody(source: string, name: string): string {
  const match = new RegExp(`\\n( *)fn ${name}\\b[^{]*\\{([\\s\\S]*?)\\n\\1\\}`).exec(source);
  if (!match) throw new Error(`Rust function ${name} not found`);
  return match[2];
}

describe("values shared with the Tauri shell", () => {
  it("menu, tray, and mode event names match menu_actions.rs", () => {
    expect(rustStr(menuActionsRs, "APP_MENU_EVENT")).toBe(APP_MENU_EVENT);
    expect(rustStr(menuActionsRs, "APP_MODE_EVENT")).toBe(APP_MODE_CHANGED_EVENT);
    expect(rustStr(menuActionsRs, "APP_MODE_REQUEST_EVENT")).toBe(APP_MODE_REQUEST_EVENT);
    expect(rustStr(menuActionsRs, "TRAY_SHOW_REQUEST_EVENT")).toBe(TRAY_SHOW_REQUEST_EVENT);
  });

  it("menu commands match the menu item ids in menu_actions.rs", () => {
    expect(rustStr(menuActionsRs, "ITEM_HOME")).toBe(MENU_COMMAND.home);
    expect(rustStr(menuActionsRs, "ITEM_SETTINGS")).toBe(MENU_COMMAND.settings);
  });

  it("app mode strings match AppMode in lib.rs", () => {
    const expected = { Desktop: APP_MODE.desktop, MenuBar: APP_MODE.menuBar };

    const asStr = rustFnBody(libRs, "as_str");
    const parse = rustFnBody(libRs, "parse");
    for (const [variant, value] of Object.entries(expected)) {
      expect(asStr, `as_str for ${variant}`).toMatch(new RegExp(`Self::${variant} => "${escapeRegExp(value)}"`));
      expect(parse, `parse for ${variant}`).toMatch(
        new RegExp(`"${escapeRegExp(value)}" => Some\\(Self::${variant}\\)`),
      );
    }

    // Every TypeScript mode has a Rust variant, and Rust has no extra ones.
    expect(Object.keys(expected).sort()).toEqual([...asStr.matchAll(/Self::(\w+) =>/g)].map((m) => m[1]).sort());
    expect(Object.values(APP_MODE).sort()).toEqual(Object.values(expected).sort());
  });

  it("window dimensions match lib.rs and tauri.conf.json", () => {
    expect(rustNum(libRs, "WINDOW_WIDTH")).toBe(WINDOW_WIDTH);
    expect(rustNum(libRs, "WINDOW_HEIGHT")).toBe(WINDOW_HEIGHT);

    const [mainWindow] = tauriConf.app.windows;
    expect(mainWindow.width).toBe(WINDOW_WIDTH);
    expect(mainWindow.height).toBe(WINDOW_HEIGHT);
  });

  it("FADE_OUT_MS matches lib.rs", () => {
    expect(rustNum(libRs, "FADE_OUT_MS")).toBe(FADE_OUT_MS);
  });

  it("every window:* event emitted in lib.rs is a TypeScript constant", () => {
    const emitted = new Set([...libRs.matchAll(/"(window:[^"]+)"/g)].map((m) => m[1]));
    expect([...emitted].sort()).toEqual([WINDOW_HIDE_REQUESTED_EVENT, WINDOW_SHOWN_EVENT].sort());
  });
});
