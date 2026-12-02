# Window Visuals and Fade In / Out

> **Current as of December 2, 2026.**

## What it does

- The window is transparent at the OS level in both modes.
- **Desktop mode**: a native macOS rounded window with a dark native title bar
  (`titleBarStyle: "Transparent"`, `hiddenTitle: true`) holding the traffic
  lights. The title bar uses the same zinc background as the app body. The
  window is draggable by its native title bar. `WindowFrame` drops its own
  border/rounding in this mode because the native window supplies them.
- **Menu-bar mode**: a frameless `280×454` popup with the rounded bordered
  `WindowFrame` card. The web build shows the same card.
- Showing and hiding the menu-bar popup fade the window: ~100 ms fade-in and
  ~220 ms fade-out. Fading applies to tray toggle, close request, and focus
  loss. Desktop mode never fades; it is a normal always-visible window.

## Architecture

- **Transparent window** (`src-tauri/tauri.conf.json`): `app.macOSPrivateApi:
true`; window `transparent: true`, `backgroundColor: "#18181b"`, `shadow:
true`, `decorations: true`, `titleBarStyle: "Transparent"`, `hiddenTitle:
true`. Requires the `macos-private-api` feature on the `tauri` crate
  (`src-tauri/Cargo.toml`).
- **Window size**: the webview content is `280×454` in both modes, and both
  mode switches set it explicitly. In Desktop mode the native title bar sits
  outside that area. Switching to menu-bar mode removes decorations and makes
  the window background transparent; switching back restores them and
  recenters the window on the monitor under the cursor.
- **Background color**: Desktop mode (including launch) sets the native window
  background to zinc so the transparent title bar matches the body. Menu-bar
  mode sets it back to transparent so the rounded card's corners show through.
- **No first-paint flash**: an inline `<style>` in `index.html` sets `html,
body { background: transparent }`, and `--background` in `src/index.css` is
  `transparent`. `Layout` paints zinc behind desktop and web content only.
- **Fade** is CSS-driven and timed by Rust:
  - `src-tauri/src/lib.rs` owns the timing. `hide_with_fade` emits
    `window:hide-requested`, then hides after `FADE_OUT_MS + 40ms` (the extra
    40 ms covers event delivery), so a stalled frontend can't keep the window
    on screen.
  - `window:shown` is emitted by `toggle_window` right after `show()`, by
    `show_tray_window` (always, so a cancelled fade restores opacity even if
    the window never left the screen), and on switching to Desktop mode.
  - `src/hooks/use-window-fade.ts` (called from `App`) listens for both events
    and only applies opacity transitions in menu-bar mode. Desktop always
    forces opacity to 1.
  - `HIDING` and `HIDE_GENERATION` guard against a tray click or mode switch
    racing a pending hide. A pending hide only runs if its generation is still
    current and the app is still in menu-bar mode.

## Notes

- `window:shown` and `window:hide-requested` are **custom** events. Their
  names and `FADE_OUT_MS` are defined in `src/constants/window.ts` and in
  `lib.rs`; `src/constants/native-sync.test.ts` fails if the two drift.
- `FADE_IN_MS` is frontend-only and lives in `use-window-fade.ts`. Rust only
  times the fade-out.
- Non-Tauri (browser, Playwright, jsdom) short-circuits on `isTauri()`, so the
  fade never runs in tests or the web preview.
- Switching between modes is immediate; entering menu-bar mode hides the window
  after notifying the frontend, without waiting for the fade.
