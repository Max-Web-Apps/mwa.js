import { getHostWindow } from './env.js';
import { MaxEnvironmentError, MaxLaunchParamsError } from './errors.js';
import type { LaunchParams, MaxPlatform, MaxWebApp, UnsafeInitData } from './types.js';

const contexts = new WeakMap<Window, LaunchParams>();

function parameters(raw: string, form: boolean): Map<string, string> {
  const values = new Map<string, string>();
  const decode = (part: string) => decodeURIComponent(form ? part.replaceAll('+', ' ') : part);
  for (const pair of raw.split('&')) {
    const index = pair.indexOf('=');
    if (index <= 0) throw new MaxLaunchParamsError('malformed_parameters');
    let key: string;
    let value: string;
    try {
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

export function readLaunchParams(host: Window): LaunchParams | undefined {
  const cached = contexts.get(host);
  if (cached) return cached;
  const hashes = [host.location?.hash];
  const navigation = host.performance?.getEntriesByType('navigation')[0];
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
      } else if (['hash', 'ip', 'query_id', 'start_param'].includes(key)) {
        unsafe[key] = value;
      }
    }
    const platform = outer.get('WebAppPlatform');
    const result: LaunchParams = Object.freeze({
      initData,
      initDataUnsafe: unsafe as UnsafeInitData,
      platform: ['android', 'ios', 'desktop', 'web'].includes(platform ?? '') ? platform as MaxPlatform : undefined,
      version: outer.get('WebAppVersion'),
      deviceName: outer.get('WebAppDeviceName'),
    });
    contexts.set(host, result);
    return result;
  }
  return undefined;
}

export function retrieveLaunchParams(webApp?: MaxWebApp): LaunchParams {
  if (!webApp) {
    const host = getHostWindow();
    const params = host && readLaunchParams(host);
    if (!params) throw new MaxEnvironmentError();
    return params;
  }
  if (!webApp.initData) throw new MaxEnvironmentError();
  return {
    initData: webApp.initData,
    initDataUnsafe: webApp.initDataUnsafe ?? undefined,
    platform: webApp.platform ?? undefined,
    version: webApp.version ?? undefined,
    deviceName: webApp.deviceName ?? undefined,
  };
}

/** Returns the original initData string for server-side validation. */
export function retrieveRawInitData(webApp?: MaxWebApp): string {
  return retrieveLaunchParams(webApp).initData;
}
