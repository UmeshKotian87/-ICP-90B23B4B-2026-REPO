import { useEffect, useState } from 'react';

// useState that persists to localStorage. Falls back gracefully if storage is blocked.
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable: app still works, just without persistence */
    }
  }, [key, value]);

  return [value, setValue];
}
