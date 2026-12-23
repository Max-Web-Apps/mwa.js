import { Window } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { FORM_RAW } from '../../../test/fixture.js';

import {
  createWebApp, isMWA, MaxEnvironmentError, onEvent, postEvent, request, retrieveLaunchParams,
  retrieveRawInitData, supports, type MaxPlatform, type MaxWebApp,
} from './index.js';

describe('MAX launch context', () => {
  it('keeps form data intact and ignores the legacy numeric-ID facade in the same window', () => {
    const host = new Window({ url: 'https://app.example/#WebAppData=' + encodeURIComponent(FORM_RAW) });
    Object.assign(host, {
      WebViewHandler: { postEvent: vi.fn() },
      [Symbol.for('@mwa.js/bridge/runtime/v2')]: { webApp: { initDataUnsafe: { user: { id: 1 } } } },
    });
    vi.stubGlobal('window', host);
    const app = createWebApp()!;
    expect(app.initData).toBe(FORM_RAW);
    expect(app.initDataUnsafe).toMatchObject({
      query_id: 'literal+plus', user: { id: '9223372036854775807', first_name: 'Кот 🐈 + %20' },
      chat: { id: '-9223372036854775808', type: 'CHAT' },
    });
  });

  it.each([false, true])('preserves string IDs and launch data (legacy JSON parser: %s)', legacy => {
    const parse = JSON.parse;
    if (legacy) {
      vi.spyOn(JSON, 'parse').mockImplementation((raw, reviver) =>
        parse(raw, reviver && ((key, value) => reviver(key, value))));
    }

    for (const id of ['0', '1', '-123456789', '9007199254740993', '9223372036854775807', '-9223372036854775808']) {
      const name = 'Лео + "id":123 \\ 987';
      const user = encodeURIComponent(`{"note":{"id":12},"first_name":${JSON.stringify(name)},"id":${id}}`).replaceAll('%20', '+');
      const chat = encodeURIComponent(`{"id":${id},"type":"DIALOG"}`);
      const raw = `user=${user}&chat=${chat}&start_param=a+b%2Bc%2520`;
      vi.stubGlobal('window', new Window({ url: 'https://app.example/#WebAppData=' + encodeURIComponent(raw) }));
      const launch = retrieveLaunchParams();
      expect(launch.initData).toBe(raw);
      expect(launch.initDataUnsafe).toMatchObject({
        user: { id, first_name: name }, chat: { id, type: 'DIALOG' }, start_param: 'a b+c%20',
      });
    }
  });

  it('preserves raw data when a display ID is outside int64 or not an integer', () => {
    const raw = 'user=' + encodeURIComponent('{"id":9223372036854775808,"first_name":"MAX"}')
      + '&chat=' + encodeURIComponent('{"id":1.5,"type":"DIALOG"}');
    vi.stubGlobal('window', new Window({ url: 'https://app.example/#WebAppData=' + encodeURIComponent(raw) }));
    expect(retrieveLaunchParams()).toMatchObject({ initData: raw, initDataUnsafe: {} });
    expect(retrieveLaunchParams().initDataUnsafe?.user).toBeUndefined();
    expect(retrieveLaunchParams().initDataUnsafe?.chat).toBeUndefined();
  });

  it('can be imported and called without a browser', async () => {
    expect(createWebApp()).toBeUndefined();
    expect(isMWA()).toBe(false);
    expect(supports('requestContact')).toBe(false);
    expect(() => retrieveLaunchParams()).toThrow(MaxEnvironmentError);
    expect(() => retrieveRawInitData()).toThrow(MaxEnvironmentError);
    expect(() => postEvent('WebAppOpenLink', { url: 'https://example.com' })).toThrow(MaxEnvironmentError);
    expect(() => onEvent('WebAppBackButtonPressed', () => {})).toThrow(MaxEnvironmentError);
    await expect(request('WebAppGetViewportSize')).rejects.toBeInstanceOf(MaxEnvironmentError);
  });

  it('distinguishes a loaded script from a MAX launch', () => {
    vi.stubGlobal('window', { WebApp: { initData: null, version: null, platform: null } });
    expect(createWebApp()).toBeUndefined();
    expect(isMWA()).toBe(false);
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
    expect(createWebApp()).toBeUndefined();
    expect(isMWA(webApp)).toBe(true);
    expect(retrieveLaunchParams(webApp)).toEqual({ ...webApp, deviceName: undefined });
    expect(retrieveRawInitData(webApp)).toBe('key=a%2Bb');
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
