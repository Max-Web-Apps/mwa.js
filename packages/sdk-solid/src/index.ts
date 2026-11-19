import type { Computed } from '@mwa.js/sdk';
import { type Accessor, createSignal, getOwner, onCleanup } from 'solid-js';

export * from '@mwa.js/sdk';

/** Call from a component or a reactive root. */
export function useComputed<T>(source: Computed<T>): Accessor<T> {
  if (!getOwner()) throw new Error('useComputed requires an active Solid owner.');
  const [value, setValue] = createSignal(source());
  onCleanup(source.subscribe(next => setValue(() => next)));
  return value;
}
