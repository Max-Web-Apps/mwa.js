import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import {
  createWebApp, isMMA, MaxBridgeError, MaxLaunchParamsError, onEvent, postEvent, request, retrieveLaunchParams,
  retrieveRawInitData, type PermissionsInfo, type PostEventArguments, type RequestArguments, type ViewportSize,
} from './index.js';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function receiver(browser: Window) {
  return (browser as unknown as { WebApp: { sendEvent(name: string, json?: string): unknown } }).WebApp;
}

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
    receiver(browser).sendEvent('WebAppResult', JSON.stringify({ requestId: commands[index]!.data.requestId, ...data }));
  };
  return { browser, commands, reply, send, app: createWebApp()! };
}

describe('independent MAX bridge', () => {
  it('creates an own bridge from launch parameters and a native proxy', () => {
    const { app } = native();
    expect(isMMA()).toBe(true);
    expect(createWebApp()).toBe(app);
    expect(retrieveLaunchParams().initDataUnsafe?.start_param).toBe('a+b');
    expect(retrieveRawInitData()).toBe('query_id=test&start_param=a%2Bb');
  });
  it('routes concurrent requests in reverse order and releases the callback', async () => {
    const { app, reply, browser, commands } = native();
    const first = app.getViewportSize!();
    const second = request('WebAppGetViewportSize');
    expectTypeOf(second).toEqualTypeOf<Promise<ViewportSize>>();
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
    receiver(browser).sendEvent('WebAppBackButtonPressed');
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
    expect(() => retrieveLaunchParams()).toThrow(MaxLaunchParamsError);
  });
  it('retains launch data across hash router navigation', () => {
    const { browser } = native();
    const params = retrieveLaunchParams();
    browser.location.hash = '#/catalog';
    expect(retrieveLaunchParams()).toBe(params);
  });

  it('keeps low-level event subscriptions independent and restores the existing native callback', async () => {
    const { browser, reply } = native();
    const original = vi.fn(function (this: unknown) {
      expect(this).toBe(holder);
      return 'previous';
    });
    const holder = {};
    Object.defineProperty(holder, 'sendEvent', { value: original, configurable: true });
    const descriptor = Object.getOwnPropertyDescriptor(holder, 'sendEvent');
    Object.defineProperty(browser, 'WebApp', { value: holder });
    const listener = vi.fn();
    const stopFirst = onEvent('WebAppBackButtonPressed', listener);
    const stopSecond = onEvent('WebAppBackButtonPressed', listener);
    const pending = request('WebAppGetViewportSize');
    expect(receiver(browser).sendEvent('WebAppBackButtonPressed', '{"requestId":1}')).toBe('previous');
    expect(receiver(browser).sendEvent('WebAppBackButtonPressed', '{"requestId":"other"}')).toBe('previous');
    expect(listener).not.toHaveBeenCalled();
    receiver(browser).sendEvent('WebAppBackButtonPressed');
    expect(listener).toHaveBeenCalledTimes(2);
    stopFirst();
    stopFirst();
    receiver(browser).sendEvent('WebAppBackButtonPressed');
    expect(listener).toHaveBeenCalledTimes(3);
    stopSecond();
    expect(receiver(browser).sendEvent).not.toBe(original);
    // Invalid results reject and release the same hook as successful responses.
    reply(0, { width: 1, height: 2 });
    await expect(pending).rejects.toMatchObject({ code: 'invalid_response' });
    expect(Object.getOwnPropertyDescriptor(holder, 'sendEvent')).toEqual(descriptor);
  });

  it('aborts pending requests and clears timers without dispatching late replies as events', async () => {
    vi.useFakeTimers();
    const { browser, commands } = native();
    const controller = new AbortController();
    const listener = vi.fn();
    const stop = onEvent('WebAppBackButtonPressed', listener);
    const result = request('WebAppGetViewportSize', undefined, { signal: controller.signal, timeout: 500 });
    const rejection = expect(result).rejects.toThrow('cancelled');
    controller.abort(new Error('cancelled'));
    receiver(browser).sendEvent('WebAppBackButtonPressed', JSON.stringify({ requestId: commands[0]!.data.requestId }));
    await rejection;
    expect(vi.getTimerCount()).toBe(0);
    expect(listener).not.toHaveBeenCalled();
    stop();
    expect('WebApp' in browser).toBe(false);
    await expect(request('WebAppGetViewportSize', undefined, { signal: controller.signal })).rejects.toThrow('cancelled');
    expect(commands).toHaveLength(1);
  });

  it('does not send if the signal aborts while installing the native callback', async () => {
    const { browser, commands } = native();
    const controller = new AbortController();
    const reason = new Error('cancelled during setup');
    const getter = () => {
      controller.abort(reason);
      return undefined;
    };
    Object.defineProperty(browser, 'WebApp', { get: getter, configurable: true });

    await expect(request('WebAppGetViewportSize', undefined, { signal: controller.signal })).rejects.toBe(reason);
    expect(commands).toHaveLength(0);
    expect(Object.getOwnPropertyDescriptor(browser, 'WebApp')?.get).toBe(getter);
  });

  it('supports an explicit timeout without changing the MAX timeout code', async () => {
    vi.useFakeTimers();
    const { browser } = native();
    const rejection = expect(request('WebAppRequestPhone', undefined, { timeout: 5 })).rejects.toEqual({
      error: { code: 'client.request_phone.request_timeout' },
    });
    await vi.advanceTimersByTimeAsync(5);
    await rejection;
    expect('WebApp' in browser).toBe(false);
  });

  it('posts without installing a callback and rejects untyped command shapes at compile time', () => {
    const { browser, commands } = native();
    postEvent('WebAppOpenMaxLink', { url: 'https://max.ru/example' });
    expect(commands).toEqual([{ name: 'WebAppOpenMaxLink', data: { url: 'https://max.ru/example' } }]);
    expect('WebApp' in browser).toBe(false);
    expectTypeOf<['WebAppOpenMaxLink', { url: number }]>().not.toExtend<PostEventArguments>();
    expectTypeOf<['WebAppDownloadFile']>().not.toExtend<RequestArguments>();
    expectTypeOf<['WebAppDownloadFile', { url: string; fileName: string }]>().not.toExtend<RequestArguments>();
    expectTypeOf<['WebAppGetViewportSize' | 'WebAppDownloadFile']>().not.toExtend<RequestArguments>();
  });

  it('supports manager wire payloads, query IDs and typed results directly', async () => {
    const { commands, reply } = native();
    const permissions = request('WebAppPermissionsRequestAccess', { permissions: [{ camera: true }], reason: 'scan' });
    const nfc = request('WebAppNfcEmulateNfcTag');
    const haptic = request('WebAppHapticFeedbackImpact', { impactStyle: 'light', disableVibrationFallback: true });
    const biometry = request('WebAppBiometryRequestAuth', { reason: 'sign in' });
    expectTypeOf(permissions).toEqualTypeOf<Promise<PermissionsInfo>>();
    expectTypeOf(haptic).toEqualTypeOf<Promise<{ status: 'impactOccured' }>>();
    expect(commands).toEqual([
      { name: 'WebAppPermissionsRequestAccess', data: { permissions: [{ camera: true }], reason: 'scan', queryId: 'test', requestId: expect.any(String) } },
      { name: 'WebAppNfcEmulateNfcTag', data: { queryId: 'test', requestId: expect.any(String) } },
      { name: 'WebAppHapticFeedbackImpact', data: { impactStyle: 'light', disableVibrationFallback: true, queryId: 'test', requestId: expect.any(String) } },
      { name: 'WebAppBiometryRequestAuth', data: { reason: 'sign in', queryId: 'test', requestId: expect.any(String) } },
    ]);
    const permission = {
      available: true, systemAccessGranted: true, systemAccessRequested: true,
      appAccessGranted: true, appAccessRequested: true,
    };
    reply(3, { status: 'authorized', token: 'fixture' });
    reply(2, { status: 'impactOccured' });
    reply(1, { status: 'stopped' });
    reply(0, { camera: permission, mic: permission });
    await expect(permissions).resolves.toEqual({ camera: permission, mic: permission });
    await expect(nfc).resolves.toEqual({ status: 'stopped' });
    await expect(haptic).resolves.toEqual({ status: 'impactOccured' });
    await expect(biometry).resolves.toEqual({ status: 'authorized', token: 'fixture' });
  });

  it('rejects an invalid timeout before sending', async () => {
    const { commands, browser } = native();
    const result = request('WebAppGetViewportSize', undefined, { timeout: Infinity });
    await expect(result).rejects.toBeInstanceOf(MaxBridgeError);
    expect(commands).toHaveLength(0);
    expect('WebApp' in browser).toBe(false);
  });
});
