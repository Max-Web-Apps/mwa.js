import { vi } from 'vitest';

export function createSource<T>(initial: T) {
  let value = initial;
  let notify: ((next: T, before: T) => void) | undefined;
  const unsubscribe = vi.fn(() => { notify = undefined; });
  const source = Object.assign(() => value, {
    subscribe: vi.fn((listener: (next: T, prev: T) => void) => {
      notify = listener;
      return unsubscribe;
    }),
  });
  return {
    source,
    unsubscribe,
    update(next: T) {
      const previous = value;
      value = next;
      notify?.(next, previous);
    },
  };
}
