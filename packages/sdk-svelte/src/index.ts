import type { Computed } from '@mwa.js/sdk';
import { readable, type Readable } from 'svelte/store';

export * from '@mwa.js/sdk';

export function useComputed<T>(source: Computed<T>): Readable<T> {
  return readable(source(), set => {
    const unsubscribe = source.subscribe(next => set(next));
    set(source());
    return unsubscribe;
  });
}
