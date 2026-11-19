import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { getWebApp, isMMA, retrieveLaunchParams } from './index.js';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function native(raw = 'query_id=test&start_param=a%2Bb') {
  const browser = new Window({ url: 'https://app.example/#WebAppData=' + encodeURIComponent(raw) + '&WebAppPlatform=android&WebAppVersion=26.20.0' });
  const commands: { name: string; data: Record<string, unknown> }[] = [];
  const send = vi.fn(function (this: unknown, name: string, json: string) {
    expect(this).toBe(proxy);
    commands.push({ name, data: JSON.parse(json) });
  });
  const proxy = { postEvent: send };
  Object.assign(browser, { WebViewHandler: proxy });
  vi.stubGlobal('window', browser);
  const reply = (index: number, data: object) => {
    const receiver = (browser as unknown as { WebApp: { sendEvent(name: string, json: string): void } }).WebApp;
    receiver.sendEvent('WebAppResult', JSON.stringify({ requestId: commands[index]!.data.requestId, ...data }));
  };
  return { browser, commands, reply, send, app: getWebApp()! };
}

describe('independent MAX bridge', () => {
  it('creates an own bridge from launch parameters and a native proxy', () => {
    const { app } = native();
    expect(isMMA()).toBe(true);
    expect(getWebApp()).toBe(app);
    expect(retrieveLaunchParams().initDataUnsafe?.start_param).toBe('a+b');
  });
  it('routes concurrent requests in reverse order and releases the callback', async () => {
    const { app, reply, browser, commands } = native();
    const first = app.getViewportSize!();
    const second = app.getViewportSize!();
    expect(commands[0]!.data.requestId).not.toBe(commands[1]!.data.requestId);
    reply(1, { width: '200', height: '300' });
    reply(0, { width: '100', height: '150' });
    await expect(first).resolves.toEqual({ width: '100', height: '150' });
    await expect(second).resolves.toEqual({ width: '200', height: '300' });
    expect('WebApp' in browser).toBe(false);
  });
  it('preserves client errors', async () => {
    const { app, reply } = native();
    const promise = app.requestContact!();
    const error = { error: { code: 'client.request_phone.refused', details: 'fixture' } };
    reply(0, error);
    await expect(promise).rejects.toEqual(error);
  });
  it('times out and releases the callback', async () => {
    vi.useFakeTimers();
    const { app, browser } = native();
    const assertion = expect(app.getViewportSize!()).rejects.toEqual({
      error: { code: 'client.get_viewport_size.request_timeout' },
    });
    await vi.advanceTimersByTimeAsync(10000);
    await assertion;
    expect('WebApp' in browser).toBe(false);
  });
  it('recovers from an exception while sending', async () => {
    const { app, send, browser, reply } = native();
    send.mockImplementationOnce(() => { throw new Error('fixture'); });
    await expect(app.getViewportSize!()).rejects.toMatchObject({ code: 'send_failed' });
    expect('WebApp' in browser).toBe(false);
    const retry = app.getViewportSize!();
    reply(0, { width: '500', height: '700' });
    await expect(retry).resolves.toEqual({ width: '500', height: '700' });
  });
  it('delivers back events once per listener and restores the callback', () => {
    const { app, browser, commands } = native();
    const callback = vi.fn();
    app.BackButton!.onClick!(callback);
    app.BackButton!.onClick!(callback);
    app.BackButton!.show!();
    expect(app.BackButton!.isVisible).toBe(true);
    expect(commands[0]).toEqual({ name: 'WebAppSetupBackButton', data: { isVisible: true } });
    const receiver = (browser as unknown as { WebApp: { sendEvent(name: string, json: string): void } }).WebApp;
    receiver.sendEvent('WebAppBackButtonPressed', '{}');
    expect(callback).toHaveBeenCalledTimes(1);
    app.BackButton!.offClick!(callback);
    expect('WebApp' in browser).toBe(false);
  });
  it('builds storage commands with queryId and null removal', async () => {
    const { app, reply, commands } = native();
    const result = app.DeviceStorage!.removeItem!('a+b');
    expect(commands[0]).toMatchObject({ name: 'WebAppDeviceStorageSaveKey', data: { key: 'a+b', value: null, queryId: 'test' } });
    reply(0, { status: 'removed' });
    await expect(result).resolves.toEqual({ status: 'removed' });
  });
  it('shares integer identifiers without Number conversion', async () => {
    const { app, commands, reply } = native();
    const result = app.shareMaxContent!({ mid: 'mid.ffffffffffffffff7fffffffffffffff', chatType: 'CHAT' });
    expect(commands[0]!.data).toMatchObject({ chatId: '-1', messageId: '9223372036854775807' });
    reply(0, { status: 'shared' });
    await result;
  });
  it('deduplicates successful biometric initialization', async () => {
    const { app, commands, reply } = native();
    const first = app.BiometricManager!.init!();
    const second = app.BiometricManager!.init!();
    expect(commands).toHaveLength(1);
    reply(0, { available: true, type: ['face'], accessGranted: true, accessRequested: true, tokenSaved: false, deviceId: null });
    await first;
    await second;
    expect(app.BiometricManager!.isInited).toBe(true);
  });
  it.each(['WebAppData=a&WebAppData=b', 'WebAppData=%ZZ', 'WebAppData=' + encodeURIComponent('x=1&x=2')])('rejects malformed launch data %s', hash => {
    vi.stubGlobal('window', new Window({ url: 'https://app.example/#' + hash }));
    expect(() => retrieveLaunchParams()).toThrow();
  });
  it('retains launch data across hash router navigation', () => {
    const { browser } = native();
    const params = retrieveLaunchParams();
    browser.location.hash = '#/catalog';
    expect(retrieveLaunchParams()).toBe(params);
  });
});
