import { createWebApp, MaxEnvironmentError, retrieveLaunchParams, type MaxWebApp } from '@mwa.js/bridge';

import { getState, replaceSession, type Session } from './globals.js';

export interface InitOptions {
  webApp?: MaxWebApp;
  targetOrigin?: string;
}

/** Connects to MAX. The returned cleanup only affects this initialization. */
export function init({ targetOrigin, webApp = createWebApp(targetOrigin ? { targetOrigin } : {}) }: InitOptions = {}): VoidFunction {
  if (!webApp) throw new MaxEnvironmentError();

  const session: Session = {
    webApp,
    launchParams: Object.freeze(retrieveLaunchParams(webApp)),
    cleanups: new Set(),
  };
  try {
    replaceSession(session);
  } catch (error) {
    if (getState().session === session) replaceSession(undefined);
    throw error;
  }
  return () => {
    if (getState().session === session) replaceSession(undefined);
  };
}
