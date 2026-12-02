# Known Issues

Latent issues and small cleanups, documented so they can be picked at a future date.

## Small-sized issues

1. **Clamp is one-directional**: raising a duration mid-session does not rescale upward, and an idle timer at full duration does not follow a raised setting. Locked in by the test `does not rescale the remaining time upward when the phase duration grows`. Revisit only if proportional rescale (or idle-follows-setting) is the wanted UX.
2. **Same-day restore advances at most one phase**: a running timer restored after more than one full phase elapsed moves to the next phase idle and discards the remaining elapsed time. Defensible (avoids silently racking up completions); revisit if multi-phase catch-up matters. Cross-day snapshots are discarded instead of advanced.
3. **A running timer is reset at the day boundary**: the rollover reset starts a fresh work phase even if a session is actively running at the reset hour. This is intentional so the first view of a new day is always the focused work phase. Revisit if preserving a late-night in-progress session matters more.
4. **Day rollover can lag while stopped**: the day is checked on each wakeup, which is every second while running but every 30 seconds while idle or paused, plus focus and visibility events. A stopped timer can show the previous day's count for up to 30 seconds after the reset hour. The persisted snapshot can carry the stale day until then too (`restoreTimerState` discards stale-day snapshots on load, so there is no data loss).
5. **Background throttling needs macOS 14**: `backgroundThrottling: "disabled"` in `src-tauri/tauri.conf.json` only works on macOS 14 or later. On older versions, a hidden menu-bar window can still play the phase-end sound and notification late, although the display catches up when the window is shown.
6. **Tray clicks are ignored during the fade-out**: once the menu-bar popup starts hiding, `toggle_window` in `src-tauri/src/lib.rs` returns early while `HIDING` is set, so clicking the tray icon again within the ~220 ms fade does not keep the window open; it finishes hiding and needs another click. Tray menu **Show Pomodoro** and **Settings…** do cancel a pending hide (`show_tray_window` calls `cancel_pending_hide`). Revisit if a quick re-click feels unresponsive.
