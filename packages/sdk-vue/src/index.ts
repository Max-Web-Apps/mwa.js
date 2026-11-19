import type { Computed } from '@mwa.js/sdk';
import { getCurrentScope, onScopeDispose, type ShallowRef, shallowReadonly, shallowRef } from 'vue';

export * from '@mwa.js/sdk';

/** Call from a component setup or an active effect scope. */
export function useComputed<T>(source: Computed<T>): Readonly<ShallowRef<T>> {
  if (!getCurrentScope()) throw new Error('useComputed requires an active Vue effect scope.');
  const value = shallowRef<T>(source());
  onScopeDispose(source.subscribe(next => { value.value = next; }));
  return shallowReadonly(value);
}
