"use client";

import { useEffect, useState } from "react";

/**
 * Returns `value`, but keeps the last non-null value for `holdMs` after it
 * becomes null, so exit animations can finish with their content intact.
 */
export function useRetainedValue<T>(value: T | null, holdMs: number): T | null {
  const [retained, setRetained] = useState<T | null>(value);

  useEffect(() => {
    if (value !== null) {
      setRetained(value);
      return;
    }
    const timer = window.setTimeout(() => setRetained(null), holdMs);
    return () => window.clearTimeout(timer);
  }, [value, holdMs]);

  return value ?? retained;
}
