import { useState } from 'react';
import { safeLocalStorage, safeSessionStorage } from '@/lib/safeStorage';

const COUNT_KEY = 'zh_visit_count';
const SESSION_KEY = 'zh_visit_counted';

/** Number of visits in this browser, counting the current one (a visit = a browser session). */
export function useVisitCount(): number {
  const [count] = useState(() => {
    try {
      const stored = Number(safeLocalStorage.getItem(COUNT_KEY)) || 0;
      if (safeSessionStorage.getItem(SESSION_KEY)) return Math.max(stored, 1);
      const next = stored + 1;
      safeLocalStorage.setItem(COUNT_KEY, String(next));
      safeSessionStorage.setItem(SESSION_KEY, '1');
      return next;
    } catch {
      return 1;
    }
  });
  return count;
}
