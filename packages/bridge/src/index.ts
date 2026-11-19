import { ownWebApp, readLaunchParams, type BridgeOptions } from './runtime.js';
export { MaxBridgeError, MaxLaunchParamsError } from './runtime.js';
export type { BridgeOptions } from './runtime.js';

import type { LaunchParams, MaxPlatform, MaxWebApp } from './types.js';

export type * from './types.js';

declare global {
  interface Window {
    readonly WebApp?: MaxWebApp;
  }
}

export class MaxEnvironmentError extends Error {
  readonly name = 'MaxEnvironmentError';
  readonly code = 'max_environment_unavailable';

  constructor() {
    super('MAX launch data or client transport is unavailable.');
  }
}

export function getWebApp(options?: BridgeOptions): MaxWebApp | undefined {
  return ownWebApp(options);
}

/** Detects a launch context. This check does not authenticate the user. */
export function isMMA(webApp = getWebApp()): boolean {
  return Boolean(webApp?.initData);
}

export function retrieveLaunchParams(webApp?: MaxWebApp): LaunchParams {
  if (!webApp) {
    const params = readLaunchParams();
    if (!params) throw new MaxEnvironmentError();
    return params;
  }
  const initData = webApp?.initData;
  if (!initData) throw new MaxEnvironmentError();
  return {
    initData,
    initDataUnsafe: webApp.initDataUnsafe ?? undefined,
    platform: webApp.platform ?? undefined,
    version: webApp.version ?? undefined,
    deviceName: webApp.deviceName ?? undefined,
  };
}

type MethodKeys<T> = {
  [K in keyof T]-?: NonNullable<T[K]> extends (...args: never[]) => unknown ? K : never;
}[keyof T] & string;

type ManagerName = {
  [K in keyof MaxWebApp]-?: NonNullable<MaxWebApp[K]> extends object
    ? MethodKeys<NonNullable<MaxWebApp[K]>> extends never ? never : K
    : never;
}[keyof MaxWebApp] & string;

export type MaxMethod = MethodKeys<MaxWebApp> | {
  [K in ManagerName]: `${K}.${MethodKeys<NonNullable<MaxWebApp[K]>>}`;
}[ManagerName];

const mobile: readonly MaxPlatform[] = ['android', 'ios'];
const nonWeb: readonly MaxPlatform[] = [...mobile, 'desktop'];
const platformLimits = new Map<string, readonly MaxPlatform[]>([
  ['BiometricManager', mobile],
  ['DeviceStorage', nonWeb],
  ['HapticFeedback', mobile],
  ['NfcManager', ['android']],
  ['SecureStorage', nonWeb],
  ['downloadFile', nonWeb],
  ['getLaunchContext', mobile],
  ['shareContent', mobile],
]);

const launchContextVersions = { android: [26, 19, 2], ios: [26, 20, 0] } as const;

function versionAtLeast(version: string | null | undefined, minimum: readonly number[]): boolean {
  if (!version || !/^\d+\.\d+\.\d+$/.test(version)) return false;
  const actual = version.split('.').map(Number);
  const index = minimum.findIndex((part, position) => part !== actual[position]);
  return index === -1 || actual[index]! > minimum[index]!;
}

/** Checks method presence as well as documented platform and version restrictions. */
export function supports(method: MaxMethod, webApp = getWebApp()): boolean {
  if (!webApp) return false;
  const [feature, member] = method.split('.') as [string, string?];
  const platforms = platformLimits.get(feature);
  if (platforms && (!webApp.platform || !platforms.includes(webApp.platform))) return false;
  if (feature === 'getLaunchContext') {
    const platform = webApp.platform;
    if ((platform !== 'android' && platform !== 'ios')
      || !versionAtLeast(webApp.version, launchContextVersions[platform])) return false;
  }
  const root = webApp as unknown as Record<string, unknown>;
  const value = member ? (root[feature] as Record<string, unknown> | undefined)?.[member] : root[feature];
  return typeof value === 'function';
}
