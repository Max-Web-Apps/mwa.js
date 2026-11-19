import { createManagers } from './managers.js';
import type { LaunchParams, MaxPlatform, MaxWebApp, UnsafeInitData, DeviceStorage } from './types.js';

export interface BridgeOptions {
  targetOrigin?: string;
}

export class MaxBridgeError extends Error {
  readonly name = 'MaxBridgeError';
  constructor(readonly code: string, message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

export class MaxLaunchParamsError extends Error {
  readonly name = 'MaxLaunchParamsError';
  readonly code = 'invalid_launch_parameters';
  constructor(readonly reason: string) {
    super('Invalid MAX launch parameters: ' + reason);
  }
}

function parameters(raw: string, form: boolean): Map<string, string> {
  const values = new Map<string, string>();
  for (const pair of raw.split('&')) {
    const index = pair.indexOf('=');
    if (index <= 0) throw new MaxLaunchParamsError('malformed_parameters');
    let key: string;
    let value: string;
    try {
      const decode = (part: string) => decodeURIComponent(form ? part.replaceAll('+', ' ') : part);
      key = decode(pair.slice(0, index));
      value = decode(pair.slice(index + 1));
    } catch {
      throw new MaxLaunchParamsError('malformed_encoding');
    }
    if (values.has(key)) throw new MaxLaunchParamsError('duplicate_parameter');
    values.set(key, value);
  }
  return values;
}

const contexts = new WeakMap<Window, LaunchParams>();

export function readLaunchParams(): LaunchParams | undefined {
  if (typeof window === 'undefined') return undefined;
  const cached = contexts.get(window);
  if (cached) return cached;
  const hashes = [window.location?.hash];
  const navigation = window.performance?.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.name) hashes.push(new URL(navigation.name).hash);
  for (const hash of hashes) {
    if (!hash || !/(?:^#|&)WebApp(?:Data|Platform|Version|DeviceName)=/.test(hash)) continue;
    const outer = parameters(hash.slice(1), true);
    const initData = outer.get('WebAppData');
    if (!initData) return undefined;
    const inner = parameters(initData, false);
    const unsafe: Record<string, unknown> = {};
    for (const [key, value] of inner) {
      if (key === 'user' || key === 'chat') {
        try {
          const object: unknown = JSON.parse(value);
          if (object && typeof object === 'object' && !Array.isArray(object)) unsafe[key] = object;
        } catch { /* Raw data remains available for server validation. */ }
      } else if (key === 'auth_date') {
        if (/^\d+$/.test(value) && Number.isSafeInteger(Number(value))) unsafe[key] = Number(value);
      } else if (['hash', 'ip', 'query_id', 'start_param'].includes(key)) unsafe[key] = value;
    }
    const platform = outer.get('WebAppPlatform');
    const result: LaunchParams = Object.freeze({
      initData,
      initDataUnsafe: unsafe as UnsafeInitData,
      platform: ['android', 'ios', 'desktop', 'web'].includes(platform ?? '') ? platform as MaxPlatform : undefined,
      version: outer.get('WebAppVersion'),
      deviceName: outer.get('WebAppDeviceName'),
    });
    contexts.set(window, result);
    return result;
  }
  return undefined;
}

type Payload = Record<string, unknown>;
type Receiver = (name: string, data?: string) => unknown;
type HostWindow = Window & {
  WebViewHandler?: { postEvent(name: string, json: string): void };
};
interface Pending {
  name: string;
  resolve(value: Payload): void;
  reject(reason: unknown): void;
  timer: ReturnType<typeof setTimeout>;
}

function object(value: unknown): value is Payload {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function origin(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port
      && /\.(max|oneme)\.ru$/.test(url.hostname)) return url.origin;
  } catch { /* Report a stable configuration error below. */ }
  throw new MaxBridgeError('invalid_target_origin', 'Expected an HTTPS MAX client origin.');
}

function validResult(name: string, value: Payload): boolean {
  const fields: Record<string, readonly string[]> = {
    WebAppGetViewportSize: ['width', 'height'],
    WebAppRequestPhone: ['phone', 'authDate', 'hash'],
    WebAppGetLaunchContext: ['entryPoint'],
    WebAppOpenCodeReader: ['value'],
  };
  const required = fields[name];
  if (required) return required.every(key => typeof value[key] === 'string');
  if (name === 'WebAppChangeScreenBrightness') return typeof value.maxBrightness === 'boolean';
  if (name === 'WebAppSetupScreenCaptureBehavior') return typeof value.isScreenCaptureEnabled === 'boolean';
  if (name === 'WebAppBiometryGetInfo' || name === 'WebAppBiometryRequestAccess') {
    return typeof value.available === 'boolean' && Array.isArray(value.type)
      && ['accessGranted', 'accessRequested', 'tokenSaved'].every(key => typeof value[key] === 'boolean');
  }
  if (name === 'WebAppNfcGetInfo') return typeof value.available === 'boolean' && typeof value.enabled === 'boolean';
  if (name === 'WebAppPermissionsGetInfo' || name === 'WebAppPermissionsRequestAccess') {
    return ['camera', 'mic'].every(key => {
      const info = value[key];
      return object(info) && ['available', 'systemAccessGranted', 'systemAccessRequested', 'appAccessGranted', 'appAccessRequested']
        .every(field => typeof info[field] === 'boolean');
    });
  }
  if (name.endsWith('GetKey')) return typeof value.key === 'string' && typeof value.value === 'string';
  if (name.endsWith('Clear') || name === 'WebAppPermissionsOpenMaxSettings' || name === 'WebAppPermissionsOpenSystemSettings') return true;
  return typeof value.status === 'string';
}
export function createRuntime(params: LaunchParams, options: BridgeOptions): MaxWebApp | undefined {
  const host = window as HostWindow;
  const iframe = host.self !== host.top;
  let target: string | undefined;
  if (iframe) {
    if (options.targetOrigin) {
      target = origin(options.targetOrigin);
      if (options.targetOrigin !== target && options.targetOrigin !== target + '/') {
        throw new MaxBridgeError('invalid_target_origin', 'Expected an origin without a path.');
      }
    } else {
      const parentOrigin = host.location.ancestorOrigins?.[0] || host.document.referrer;
      if (!parentOrigin) return undefined;
      try { target = origin(parentOrigin); } catch { return undefined; }
    }
  } else if (typeof host.WebViewHandler?.postEvent !== 'function') return undefined;

  const pending = new Map<string, Pending>();
  const listeners = new Set<() => void>();
  let restore: (() => void) | undefined;
  let counter = 0;
  const prefix = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random();
  const idle = () => {
    if (!pending.size && !listeners.size) {
      restore?.();
      restore = undefined;
    }
  };
  const receive = (name: string, data: unknown) => {
    if (!/^WebApp[A-Za-z0-9]+$/.test(name) || !object(data)) return;
    if (typeof data.requestId === 'string') {
      const entry = pending.get(data.requestId);
      if (!entry) return;
      pending.delete(data.requestId);
      clearTimeout(entry.timer);
      const { requestId: _requestId, ...result } = data;
      void _requestId;
      idle();
      if ('error' in result) entry.reject(result);
      else if (!validResult(entry.name, result)) entry.reject(new MaxBridgeError('invalid_response', 'Malformed MAX response for ' + entry.name));
      else entry.resolve(result);
    } else if (name === 'WebAppBackButtonPressed') {
      for (const listener of [...listeners]) {
        if (!listeners.has(listener)) continue;
        try { listener(); } catch (error) { console.error('MAX event listener failed', error); }
      }
    }
  };
  const install = () => {
    if (restore) return;
    if (iframe) {
      const handler = (event: MessageEvent) => {
        if (event.source !== host.parent || event.origin !== target || typeof event.data !== 'string') return;
        try {
          const message: unknown = JSON.parse(event.data);
          if (object(message) && typeof message.type === 'string') {
            const { type, ...data } = message;
            receive(type, data);
          }
        } catch { /* Ignore malformed or unrelated messages. */ }
      };
      host.addEventListener('message', handler);
      restore = () => host.removeEventListener('message', handler);
    } else {
      const descriptor = Object.getOwnPropertyDescriptor(host, 'WebApp');
      const existing = host.WebApp as (MaxWebApp & { sendEvent?: Receiver }) | undefined;
      const holder = existing ?? {};
      const previous = Object.getOwnPropertyDescriptor(holder, 'sendEvent');
      const previousCallback = (holder as { sendEvent?: Receiver }).sendEvent;
      const handler: Receiver = (name, json = '{}') => {
        try { receive(name, JSON.parse(json)); } catch { /* Ignore malformed host data. */ }
        return previousCallback?.call(holder, name, json);
      };
      try {
        Object.defineProperty(holder, 'sendEvent', { value: handler, writable: true, configurable: true });
        if (!existing) Object.defineProperty(host, 'WebApp', { value: holder, writable: true, configurable: true });
      } catch (cause) {
        if (previous) Object.defineProperty(holder, 'sendEvent', previous);
        else Reflect.deleteProperty(holder, 'sendEvent');
        throw new MaxBridgeError('callback_unavailable', 'Cannot install MAX callback.', { cause });
      }
      restore = () => {
        if ((holder as { sendEvent?: Receiver }).sendEvent !== handler) return;
        if (previous) Object.defineProperty(holder, 'sendEvent', previous);
        else Reflect.deleteProperty(holder, 'sendEvent');
        if (!existing && host.WebApp === holder) {
          if (descriptor) Object.defineProperty(host, 'WebApp', descriptor);
          else Reflect.deleteProperty(host, 'WebApp');
        }
      };
    }
  };
  const send = (name: string, data: Payload = {}) => {
    if (iframe) host.parent.postMessage(JSON.stringify({ ...data, type: name }), target!);
    else host.WebViewHandler!.postEvent(name, JSON.stringify(data));
  };
  const request = <T>(name: string, data: Payload = {}, timeout = 10000): Promise<T> => {
    return new Promise<Payload>((resolve, reject) => {
      const requestId = prefix + '-' + ++counter;
      const timer = setTimeout(() => {
        pending.delete(requestId);
        idle();
        const operation = name.slice(6).match(/[A-Z][a-z]*/g)?.join('_').toLowerCase();
        reject({ error: { code: 'client.' + operation + '.request_timeout' } });
      }, timeout);
      pending.set(requestId, { name, resolve, reject, timer });
      try { install(); send(name, { ...data, requestId }); }
      catch (cause) {
        clearTimeout(timer);
        pending.delete(requestId);
        idle();
        reject(cause instanceof MaxBridgeError ? cause : new MaxBridgeError('send_failed', 'MAX command failed.', { cause }));
      }
    }) as Promise<T>;
  };
  const query = <T>(name: string, data: Payload = {}, timeout = 10000) =>
    request<T>(name, { ...data, queryId: params.initDataUnsafe?.query_id }, timeout);
  let visible = false;
  const storage = (kind: string): DeviceStorage => ({
    setItem: (key: string, value: string) => query('WebApp' + kind + 'SaveKey', { key, value }),
    getItem: (key: string) => query('WebApp' + kind + 'GetKey', { key }),
    removeItem: (key: string) => query('WebApp' + kind + 'SaveKey', { key, value: null }),
    clear: () => query('WebApp' + kind + 'Clear'),
  });
  const app: MaxWebApp = {
    initData: params.initData,
    ...(params.initDataUnsafe ? { initDataUnsafe: params.initDataUnsafe } : {}),
    ...(params.platform ? { platform: params.platform } : {}),
    ...(params.version ? { version: params.version } : {}),
    ...(params.deviceName ? { deviceName: params.deviceName } : {}),
    ...createManagers(query, params.platform),
    BackButton: {
      get isVisible() { return visible; },
      show() { send('WebAppSetupBackButton', { isVisible: true }); visible = true; },
      hide() { send('WebAppSetupBackButton', { isVisible: false }); visible = false; },
      onClick(callback: () => void) { install(); listeners.add(callback); },
      offClick(callback: () => void) { listeners.delete(callback); idle(); },
    },
    getViewportSize: () => request('WebAppGetViewportSize'),
    requestContact: () => request('WebAppRequestPhone', {}, 60000),
    getLaunchContext: () => request('WebAppGetLaunchContext'),
    enableClosingConfirmation: () => send('WebAppSetupClosingBehavior', { needConfirmation: true }),
    disableClosingConfirmation: () => send('WebAppSetupClosingBehavior', { needConfirmation: false }),
    openLink: (url: string) => send('WebAppOpenLink', { url }),
    openMaxLink: (url: string) => send('WebAppOpenMaxLink', { url }),
    downloadFile: (url: string, fileName: string) => request('WebAppDownloadFile', { url, file_name: fileName }, 60000),
    shareContent: (data) => request('WebAppShare', { ...data }, 60000),
    shareMaxContent: (data) => {
      let payload: Payload = { ...data };
      if ('mid' in data) {
        try {
          const mid = String(data.mid).replace(/^mid\./, '');
          const chat = BigInt('0x' + mid.slice(0, 16));
          payload = {
            chatId: (data.chatType === 'CHAT' ? chat - 2n ** 64n : chat).toString(),
            messageId: BigInt('0x' + mid.slice(16)).toString(),
          };
        } catch { return Promise.reject({ error: { code: 'client.web_app_max_share.invalid_request' } }); }
      }
      return request('WebAppMaxShare', payload, 60000);
    },
    openCodeReader: (fileSelect = true) => request('WebAppOpenCodeReader', { fileSelect }, 600000),
    requestScreenMaxBrightness: () => request('WebAppChangeScreenBrightness', { maxBrightness: true }),
    restoreScreenBrightness: () => request('WebAppChangeScreenBrightness', { maxBrightness: false }),
    ScreenCapture: {
      enableScreenCapture: () => request('WebAppSetupScreenCaptureBehavior', { isScreenCaptureEnabled: true }),
      disableScreenCapture: () => request('WebAppSetupScreenCaptureBehavior', { isScreenCaptureEnabled: false }),
    },
    DeviceStorage: storage('DeviceStorage'),
    SecureStorage: storage('SecureStorage'),
    HapticFeedback: {
      impactOccurred: (impactStyle: string, disableVibrationFallback = false) =>
        request('WebAppHapticFeedbackImpact', { impactStyle, disableVibrationFallback }),
      notificationOccurred: (notificationType: string, disableVibrationFallback = false) =>
        request('WebAppHapticFeedbackNotification', { notificationType, disableVibrationFallback }),
      selectionChanged: (disableVibrationFallback = false) =>
        request('WebAppHapticFeedbackSelectionChange', { disableVibrationFallback }),
    },
  };
  return app;
}

const runtimeKey = Symbol.for('@mwa.js/bridge/runtime/v1');
interface SharedRuntime { app: MaxWebApp; targetOrigin?: string }

export function ownWebApp(options: BridgeOptions = {}): MaxWebApp | undefined {
  if (typeof window === 'undefined') return undefined;
  const shared = window as unknown as Record<symbol, SharedRuntime | undefined>;
  const existing = shared[runtimeKey];
  if (existing) {
    if (options.targetOrigin && options.targetOrigin !== origin(options.targetOrigin) && options.targetOrigin !== origin(options.targetOrigin) + '/') throw new MaxBridgeError('invalid_target_origin', 'Expected an origin without a path.');
    const knownOrigin = existing.targetOrigin ?? window.location?.ancestorOrigins?.[0] ?? window.document?.referrer;
    if (options.targetOrigin && (!knownOrigin || origin(options.targetOrigin) !== origin(knownOrigin))) {
      throw new MaxBridgeError('configuration_conflict', 'The MAX parent origin is already configured.');
    }
    return existing.app;
  }
  let params: LaunchParams | undefined;
  try { params = readLaunchParams(); } catch (error) {
    if (error instanceof MaxLaunchParamsError) return undefined;
    throw error;
  }
  if (!params) return undefined;
  const app = createRuntime(params, options);
  if (app) shared[runtimeKey] = { app, ...(options.targetOrigin ? { targetOrigin: origin(options.targetOrigin) } : {}) };
  return app;
}
