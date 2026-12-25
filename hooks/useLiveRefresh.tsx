"use client";

import { useEffect, useRef } from "react";

const REFRESH_INTERVAL_MS = 15_000;

/**
 * Calls `refresh` every 15 seconds while the tab is visible, and at once when the
 * customer returns to it. Hidden tabs send nothing, and calls never overlap.
 */
export function useLiveRefresh(refresh: () => Promise<void>) {
  const latestRefresh = useRef(refresh);

  useEffect(() => {
    latestRefresh.current = refresh;
  }, [refresh]);

  useEffect(() => {
    let isRunning = false;

    const run = async () => {
      if (document.hidden || isRunning) return;
      isRunning = true;
      try {
        await latestRefresh.current();
      } finally {
        isRunning = false;
      }
    };

    const timer = setInterval(run, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", run);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, []);
}
