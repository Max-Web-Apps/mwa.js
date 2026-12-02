import type { Computed } from '@mwa.js/sdk';
import { useSyncExternalStore } from 'react';

export function useComputed<T>(source: Computed<T>, getServerSnapshot: () => T = source): T {
  return useSyncExternalStore(source.subscribe, source, getServerSnapshot);
}
