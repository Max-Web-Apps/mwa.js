/** A stable snapshot with a subscription for subsequent changes. */
export interface Computed<T> {
  (): T;
  subscribe(listener: (next: T, previous: T) => void): () => void;
}

export function createStore<State>(initial: State) {
  let state = initial;
  const listeners = new Set<(next: State, previous: State) => void>();

  return {
    set(next: State) {
      if (Object.is(state, next)) return;
      const previous = state;
      state = next;
      for (const listener of [...listeners]) {
        if (!listeners.has(listener)) continue;
        try {
          listener(next, previous);
        } catch (error) {
          // One subscriber must not prevent the others from receiving the update.
          console.error('MAX SDK subscriber failed', error);
        }
        if (!Object.is(state, next)) break;
      }
    },
    get: () => state,
    select<T>(select: (snapshot: State) => T): Computed<T> {
      const get = () => select(state);
      return Object.assign(get, {
        subscribe(listener: (next: T, previous: T) => void) {
          let previous = get();
          const notify = (nextState: State) => {
            const next = select(nextState);
            if (Object.is(next, previous)) return;
            const before = previous;
            previous = next;
            listener(next, before);
          };
          listeners.add(notify);
          return () => { listeners.delete(notify); };
        },
      });
    },
  };
}
