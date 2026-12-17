"use client";

import { useCallback, useEffect, useState } from "react";

/** Safe localStorage: private windows and blocked storage must never break a page. */
export const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage unavailable: the server copy still works */
    }
  },
  del(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

/** True while the browser has a network connection. */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOnline(navigator.onLine !== false);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return online;
}

/**
 * Keeps a form's unsaved values on this device, so a dropped connection, a closed tab or a reload does not lose them.
 * `restore` returns what was saved (and whether it differs from `initial`); `clear` removes it after a successful save.
 */
export function useDraft<T extends object>(key: string, value: T, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => store.set(`msva-draft:${key}`, JSON.stringify({ at: Date.now(), value })), 400);
    return () => clearTimeout(t);
  }, [key, value, enabled]);

  const read = useCallback((): { at: number; value: T } | null => {
    const raw = store.get(`msva-draft:${key}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [key]);
  const clear = useCallback(() => store.del(`msva-draft:${key}`), [key]);
  return { read, clear };
}

/** Video position that could not be sent yet. The newest position per class replaces older ones. */
const progressKey = (classId: string) => `msva-progress:${classId}`;
export function keepProgress(classId: string, positionSeconds: number, durationSeconds: number) {
  store.set(progressKey(classId), JSON.stringify({ positionSeconds, durationSeconds, at: Date.now() }));
}
export function takeProgress(classId: string): { positionSeconds: number; durationSeconds: number } | null {
  const raw = store.get(progressKey(classId));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
export const clearProgress = (classId: string) => store.del(progressKey(classId));
