"use client";

import { useEffect, useState } from "react";

/** Returns `value` after it has stopped changing for `ms`, so typing in a search box does not fire a request per key. */
export function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
