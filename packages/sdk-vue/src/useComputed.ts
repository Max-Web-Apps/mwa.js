import type { Computed } from '@mwa.js/sdk';
import { getCurrentInstance, getCurrentScope, inject, onScopeDispose, type ShallowRef, shallowReadonly, shallowRef, ssrContextKey } from 'vue';

/** Call from a component setup or an active effect scope. */
export function useComputed<T>(source: Computed<T>): Readonly<ShallowRef<T>> {
  if (!getCurrentScope()) throw new Error('useComputed requires an active Vue effect scope.');
  const value = shallowRef<T>(source());
  if (!getCurrentInstance() || !inject(ssrContextKey, undefined)) {
    onScopeDispose(source.subscribe(next => { value.value = next; }));
  }
  return shallowReadonly(value);
}
