import { describe, expect, it, vi } from 'vitest';

import { getWebApp, isMMA, retrieveLaunchParams, supports, type MaxPlatform, type MaxWebApp } from './index.js';

describe('MAX launch context', () => {
  it('can be imported and called without a browser', () => {
    expect(getWebApp()).toBeUndefined();
    expect(isMMA()).toBe(false);
    expect(supports('requestContact')).toBe(false);
    expect(() => retrieveLaunchParams()).toThrow(expect.objectContaining({ code: 'max_environment_unavailable' }));
  });

  it('distinguishes a loaded script from a MAX launch', () => {
    vi.stubGlobal('window', { WebApp: { initData: null, version: null, platform: null } });
    expect(getWebApp()).toBeUndefined();
    expect(isMMA()).toBe(false);
    expect(() => retrieveLaunchParams()).toThrow();
  });

  it('preserves raw authorization data and exposes client metadata', () => {
    const webApp = {
      initData: 'key=a%2Bb',
      initDataUnsafe: { start_param: 'a+b' },
      platform: 'android',
      version: '26.19.2',
    } satisfies MaxWebApp;
    vi.stubGlobal('window', { WebApp: webApp });
    expect(getWebApp()).toBeUndefined();
    expect(isMMA(webApp)).toBe(true);
    expect(retrieveLaunchParams(webApp)).toEqual({ ...webApp, deviceName: undefined });
  });
});

describe('supports', () => {
  it.each<[MaxPlatform, string, boolean]>([
    ['android', '26.19.1', false],
    ['android', '26.19.2', true],
    ['android', '26.2.12', false],
    ['android', '27.1.0', true],
    ['android', 'unknown', false],
    ['ios', '26.19.99', false],
    ['ios', '26.20.0', true],
    ['web', '27.0.0', false],
    ['desktop', '27.0.0', false],
  ])('checks launch context support on %s %s', (platform, version, expected) => {
    const webApp: MaxWebApp = {
      initData: 'mock', platform, version, async getLaunchContext() { return { entryPoint: 'tabbar' }; },
    };
    expect(supports('getLaunchContext', webApp)).toBe(expected);
  });

  it('checks manager availability and platform even when the bridge exposes the method', () => {
    const webApp: MaxWebApp = {
      initData: 'mock',
      platform: 'ios',
      NfcManager: { isInited: false, async init() { return { available: false, enabled: false }; } },
      DeviceStorage: { async getItem(key) { return { key, value: '' }; } },
    };
    expect(supports('NfcManager.init', webApp)).toBe(false);
    expect(supports('DeviceStorage.getItem', webApp)).toBe(true);
    expect(supports('DeviceStorage.getItem', { ...webApp, platform: 'web' })).toBe(false);
    expect(supports('DeviceStorage.setItem', webApp)).toBe(false);
  });
});
