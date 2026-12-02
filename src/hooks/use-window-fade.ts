import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

import { APP_MODE } from "@/constants/app-mode";
import { FADE_OUT_MS, WINDOW_HIDE_REQUESTED_EVENT, WINDOW_SHOWN_EVENT } from "@/constants/window";
import { useAppMode } from "@/context/app-mode";

/** Frontend-only. FADE_OUT_MS is shared with Rust and lives in `@/constants/window`. */
const FADE_IN_MS = 100;

export function useWindowFade() {
  const { appMode } = useAppMode();
  const [visible, setVisible] = useState(true);

  // the mount effect
  useEffect(() => {
    if (!isTauri()) return;

    const unlistenShown = listen(WINDOW_SHOWN_EVENT, () => setVisible(true));
    const unlistenHide = listen(WINDOW_HIDE_REQUESTED_EVENT, () => setVisible(false));

    return () => {
      void unlistenShown.then((fn) => fn());
      void unlistenHide.then((fn) => fn());
    };
  }, []);

  // the visibility effect
  useEffect(() => {
    const root = document.getElementById("root");
    if (!root || !isTauri()) return;

    // The desktop window is a normal always-visible window. Fading is only
    // meaningful for the menu-bar popup.
    if (appMode !== APP_MODE.menuBar) {
      root.style.transition = "";
      root.style.opacity = "1";
      return;
    }

    root.style.transition = "opacity " + (visible ? `${FADE_IN_MS}ms ease-in` : `${FADE_OUT_MS}ms ease-out`);
    root.style.opacity = visible ? "1" : "0";
  }, [appMode, visible]);
}
