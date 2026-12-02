import type { MaxBackButton } from '../types.js';

export function createBackButton(
  setVisibility: (isVisible: boolean) => void,
  subscribe: (callback: () => void) => () => void,
): MaxBackButton {
  let visible = false;
  const subscriptions = new Map<() => void, () => void>();

  return {
    get isVisible() { return visible; },
    show() { setVisibility(true); visible = true; },
    hide() { setVisibility(false); visible = false; },
    onClick(callback) {
      if (!subscriptions.has(callback)) subscriptions.set(callback, subscribe(callback));
    },
    offClick(callback) {
      const unsubscribe = subscriptions.get(callback);
      subscriptions.delete(callback);
      unsubscribe?.();
    },
  };
}
