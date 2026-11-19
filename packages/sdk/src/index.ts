import {
  getWebApp,
  MaxEnvironmentError,
  retrieveLaunchParams,
  supports as bridgeSupports,
  type LaunchParams,
  type MaxMethod,
  type MaxWebApp,
  type ViewportSize,
} from '@mwa.js/bridge';

import { createStore } from './store.js';

export * from '@mwa.js/bridge';
export type { Computed } from './store.js';

export class NotInitializedError extends Error {
  readonly name = 'NotInitializedError';
  readonly code = 'sdk_not_initialized';

  constructor() {
    super('Initialize the MAX SDK before calling this method.');
  }
}

export class MethodUnavailableError extends Error {
  readonly name = 'MethodUnavailableError';
  readonly code = 'method_unavailable';

  constructor(readonly method: MaxMethod) {
    super('MAX Bridge does not support ' + method + ' in this client.');
  }
}

export interface InitOptions {
  webApp?: MaxWebApp;
  targetOrigin?: string;
}

interface State {
  readonly launchParams: LaunchParams | undefined;
  readonly backButtonVisible: boolean;
  readonly viewport: Readonly<ViewportSize> | undefined;
}

interface Session {
  webApp: MaxWebApp;
  cleanups: Set<() => void>;
  viewportRequest: number;
}

const initialState: State = { launchParams: undefined, backButtonVisible: false, viewport: undefined };
const state = createStore(initialState);
let current: Session | undefined;

export const launchParams = state.select(snapshot => snapshot.launchParams);
export const isInitialized = state.select(snapshot => snapshot.launchParams !== undefined);

function dispose(session: Session, reset: boolean): void {
  if (current !== session) return;
  current = undefined;
  const failures: unknown[] = [];
  for (const cleanup of session.cleanups) {
    try {
      cleanup();
    } catch (error) {
      failures.push(error);
    }
  }
  if ((reset || failures.length) && current === undefined) state.set(initialState);
  if (failures.length) throw new AggregateError(failures, 'Failed to remove MAX Bridge listeners.');
}

/** Connects the SDK to MAX Bridge. The returned cleanup only affects this initialization. */
export function init({ targetOrigin, webApp = getWebApp(targetOrigin ? { targetOrigin } : {}) }: InitOptions = {}): () => void {
  if (!webApp) throw new MaxEnvironmentError();
  const params = Object.freeze(retrieveLaunchParams(webApp));
  const backButtonVisible = webApp.BackButton?.isVisible ?? false;

  if (current) dispose(current, false);
  const session: Session = { webApp, cleanups: new Set(), viewportRequest: 0 };
  current = session;
  state.set({ launchParams: params, backButtonVisible, viewport: undefined });
  return () => dispose(session, true);
}

export function supports(method: MaxMethod, webApp = current?.webApp ?? getWebApp()): boolean {
  return bridgeSupports(method, webApp);
}

function activeSession(): Session {
  if (!current) throw new NotInitializedError();
  return current;
}

function invoke<Args extends unknown[], Result>(
  session: Session,
  path: MaxMethod,
  receiver: object | undefined,
  method: ((...args: Args) => Result) | undefined,
  ...args: Args
): Result {
  if (!method || !bridgeSupports(path, session.webApp)) throw new MethodUnavailableError(path);
  return method.apply(receiver, args);
}

type WebAppMethod = Exclude<MaxMethod, `${string}.${string}`>;

function webAppMethod<Method extends WebAppMethod>(path: Method) {
  type Fn = NonNullable<MaxWebApp[Method]>;
  return (...args: Parameters<Fn>): ReturnType<Fn> => {
    const session = activeSession();
    const method = session.webApp[path] as ((...args: Parameters<Fn>) => ReturnType<Fn>) | undefined;
    return invoke(session, path, session.webApp, method, ...args);
  };
}

export const openLink = webAppMethod('openLink');
export const openMaxLink = webAppMethod('openMaxLink');
export const downloadFile = webAppMethod('downloadFile');
export const requestContact = webAppMethod('requestContact');
export const openCodeReader = webAppMethod('openCodeReader');
export const shareContent = webAppMethod('shareContent');
export const shareMaxContent = webAppMethod('shareMaxContent');
export const enableClosingConfirmation = webAppMethod('enableClosingConfirmation');
export const disableClosingConfirmation = webAppMethod('disableClosingConfirmation');

function setBackButtonVisibility(visible: boolean): void {
  const session = activeSession();
  const button = session.webApp.BackButton;
  const method = visible ? 'show' : 'hide';
  invoke(session, `BackButton.${method}`, button, button?.[method]);
  if (session === current && button) state.set({ ...state.get(), backButtonVisible: button.isVisible });
}

export const backButton = {
  isVisible: state.select(snapshot => snapshot.backButtonVisible),
  show: () => setBackButtonVisibility(true),
  hide: () => setBackButtonVisibility(false),
  onClick(callback: () => void): () => void {
    const session = activeSession();
    const button = session.webApp.BackButton;
    if (!bridgeSupports('BackButton.offClick', session.webApp)) {
      throw new MethodUnavailableError('BackButton.offClick');
    }

    let subscribed = true;
    const listener = () => {
      if (subscribed && session === current) callback();
    };
    const unsubscribe = () => {
      if (!subscribed) return;
      subscribed = false;
      session.cleanups.delete(unsubscribe);
      button?.offClick?.(listener);
    };
    session.cleanups.add(unsubscribe);
    try {
      invoke(session, 'BackButton.onClick', button, button?.onClick, listener);
    } catch (error) {
      subscribed = false;
      session.cleanups.delete(unsubscribe);
      throw error;
    }
    return unsubscribe;
  },
};

export const viewport = {
  size: state.select(snapshot => snapshot.viewport),
  async refresh(): Promise<ViewportSize> {
    const session = activeSession();
    const request = ++session.viewportRequest;
    const result = await invoke(session, 'getViewportSize', session.webApp, session.webApp.getViewportSize);
    if (session === current && request === session.viewportRequest) {
      const previous = state.get().viewport;
      if (previous?.width !== result.width || previous?.height !== result.height) {
        state.set({ ...state.get(), viewport: Object.freeze({ ...result }) });
      }
    }
    return result;
  },
};

function storage(manager: 'DeviceStorage' | 'SecureStorage') {
  return {
    setItem(key: string, value: string) {
      const session = activeSession();
      const recipient = session.webApp[manager];
      return invoke(session, `${manager}.setItem`, recipient, recipient?.setItem, key, value);
    },
    getItem(key: string) {
      const session = activeSession();
      const recipient = session.webApp[manager];
      return invoke(session, `${manager}.getItem`, recipient, recipient?.getItem, key);
    },
    removeItem(key: string) {
      const session = activeSession();
      const recipient = session.webApp[manager];
      return invoke(session, `${manager}.removeItem`, recipient, recipient?.removeItem, key);
    },
    clear() {
      const session = activeSession();
      const recipient = session.webApp[manager];
      return invoke(session, `${manager}.clear`, recipient, recipient?.clear);
    },
  };
}

export const deviceStorage = storage('DeviceStorage');
export const secureStorage = storage('SecureStorage');
