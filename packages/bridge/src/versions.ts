import type { MaxPlatform, MaxWebApp } from './types.js';
import { createWebApp } from './web-app.js';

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
  ['PermissionsManager', ['android', 'web']],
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
export function supports(method: MaxMethod, webApp = createWebApp()): boolean {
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
