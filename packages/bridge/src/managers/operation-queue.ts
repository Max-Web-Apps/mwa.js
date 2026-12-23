export function createOperationQueue<Snapshot>(initialize: () => Promise<Snapshot>) {
  let tail: Promise<void> | undefined;
  let pendingInit: Promise<Snapshot> | undefined;

  async function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    // Only adjacent init calls can share a snapshot.
    pendingInit = undefined;
    const previous = tail;
    let release!: () => void;
    const current = new Promise<void>(resolve => { release = resolve; });
    tail = current;
    try {
      if (previous) await previous;
      return await operation();
    } finally {
      if (tail === current) tail = undefined;
      release();
    }
  }

  function init() {
    if (pendingInit) return pendingInit;
    const current = enqueue(initialize).finally(() => {
      if (pendingInit === current) pendingInit = undefined;
    });
    pendingInit = current;
    return current;
  }

  return { init, enqueue };
}
