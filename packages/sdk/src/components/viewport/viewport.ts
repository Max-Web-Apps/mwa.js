import type { ViewportSize } from '@mwa.js/bridge';

import { createComponent } from '../../component.js';
import { getState, type Session } from '../../globals.js';
import { isSupported, requireMethod } from '../../is-supported.js';
import { invoke } from '../../method.js';

const core = createComponent('viewport');
let pendingMount: { session: Session; promise: Promise<void>; cancel: VoidFunction } | undefined;
let latestRequest = 0;

export const viewport = {
  isSupported: () => isSupported('getViewportSize'),
  isMounted: core.isMounted,
  width: core.select(size => size?.width),
  height: core.select(size => size?.height),
  async mount(): Promise<void> {
    const session = requireMethod('getViewportSize');
    if (core.isMounted()) return;
    if (pendingMount?.session === session) return pendingMount.promise;
    pendingMount?.cancel();

    const { webApp } = session;
    let rejectCancellation!: (reason: Error) => void;
    const cancellation = new Promise<never>((_, reject) => { rejectCancellation = reject; });
    const cancel = () => {
      rejectCancellation(new DOMException('Viewport mount was aborted.', 'AbortError'));
      cleanup();
    };
    const cleanup = () => {
      session.cleanups.delete(cancel);
      if (pendingMount?.promise === promise) pendingMount = undefined;
    };
    const request = Promise.resolve().then(async () => {
      if (pendingMount?.promise !== promise || getState().session !== session) return;
      const size = await invoke(session, 'getViewportSize', webApp, webApp.getViewportSize);
      if (pendingMount?.promise === promise) core.mount(session, Object.freeze({ ...size }));
    });
    const promise = Promise.race([request, cancellation]).finally(cleanup);
    pendingMount = { session, promise, cancel };
    session.cleanups.add(cancel);
    return promise;
  },
  unmount(): void {
    pendingMount?.cancel();
    core.unmount();
  },
  async refresh(): Promise<ViewportSize> {
    const { session, mounted } = core.requireMounted();
    const request = ++latestRequest;
    const { webApp } = session;
    const size = await invoke(session, 'getViewportSize', webApp, webApp.getViewportSize);
    if (request === latestRequest) {
      const previous = getState().components.viewport?.value;
      if (previous?.width !== size.width || previous?.height !== size.height) {
        core.update(session, mounted.lifecycle, Object.freeze({ ...size }));
      }
    }
    return size;
  },
};
