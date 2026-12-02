import type { EventListener, EventName } from './commands.js';

export function createEvents(install: () => void, release: () => void) {
  const subscriptions = new Set<(name: string) => void>();

  return {
    get size() { return subscriptions.size; },
    subscribe(name: EventName, listener: EventListener<EventName>): () => void {
      install();
      const subscription = (incoming: string) => {
        if (incoming === name) listener();
      };
      subscriptions.add(subscription);
      return () => {
        if (subscriptions.delete(subscription)) release();
      };
    },
    receive(name: string): void {
      for (const listener of [...subscriptions]) {
        if (!subscriptions.has(listener)) continue;
        try { listener(name); } catch (error) { console.error('MAX event listener failed', error); }
      }
    },
  };
}
