import { Window } from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  backButton, closingBehavior, deviceStorage, init, initData, isInitialized, isMMA, launchParams,
  openLink, qrScanner, requestContact, safeRequestContact, viewport,
  type MaxBackButton, type MaxWebApp, type ViewportSize,
} from './index.js';

function fakeBridge(): MaxWebApp & { click(): void; opened: string[] } {
  let visible = false;
  const listeners = new Set<() => void>();
  const button: MaxBackButton = {
    get isVisible() { return visible; },
    show() { visible = this === button; },
    hide() { visible = this !== button; },
    onClick(callback) { if (this === button) listeners.add(callback); },
    offClick(callback) { if (this === button) listeners.delete(callback); },
  };
  const webApp = {
    initData: 'query_id=value%2B+literal&hash=example',
    initDataUnsafe: { user: { id: 1, first_name: 'MAX' } },
    platform: 'android' as const,
    BackButton: button,
    opened: [] as string[],
    openLink(url: string) { this.opened.push(url); },
    click: () => { for (const callback of listeners) callback(); },
    DeviceStorage: {
      async setItem() {
        expect(this).toBe(webApp.DeviceStorage);
        return { status: 'updated' as const };
      },
    },
  };
  return webApp;
}

let dispose: (() => void) | undefined;
afterEach(() => { dispose?.(); dispose = undefined; });

describe('SDK session', () => {
  it('fails predictably in SSR and before initialization', () => {
    expect(isInitialized()).toBe(false);
    expect(launchParams()).toBeUndefined();
    expect(initData.raw()).toBeUndefined();
    expect(viewport.isMounted()).toBe(false);
    expect(backButton.isSupported()).toBe(false);
    expect(() => init()).toThrow(expect.objectContaining({ code: 'max_environment_unavailable' }));
    expect(() => openLink('https://example.com')).toThrow(expect.objectContaining({ code: 'sdk_not_initialized' }));
  });

  it('initializes with the own WebView Bridge and cleans up its subscriptions', async () => {
    const raw = 'query_id=value%2B+literal';
    const browser = new Window({ url: 'https://app.example/#WebAppData=' + encodeURIComponent(raw) });
    const host = Object.assign(browser, { WebViewHandler: { postEvent } }) as typeof browser & {
      WebApp?: { sendEvent(name: string, json: string): void };
    };
    function postEvent(name: string, json: string) {
      if (name !== 'WebAppGetViewportSize') return;
      const { requestId } = JSON.parse(json) as { requestId: string };
      host.WebApp!.sendEvent('WebAppResult', JSON.stringify({ requestId, width: '200', height: '400' }));
    }

    vi.stubGlobal('window', host);
    expect(isMMA()).toBe(true);
    dispose = init();
    initData.restore();
    expect(initData.raw()).toBe(raw);
    backButton.mount();
    const click = vi.fn();
    backButton.onClick(click);
    host.WebApp!.sendEvent('WebAppBackButtonPressed', '{}');
    expect(click).toHaveBeenCalledOnce();
    await viewport.mount();
    expect(viewport.width()).toBe('200');
    expect(viewport.height()).toBe('400');
    dispose();
    expect(host.WebApp).toBeUndefined();
  });

  it('uses the original receiver, parameters, return values and rejected values', async () => {
    const app = fakeBridge();
    const nativeError = { error: { code: 'client.request_contact.refused' } };
    app.requestContact = () => Promise.reject(nativeError);
    const put = vi.spyOn(app.DeviceStorage!, 'setItem');
    dispose = init({ webApp: app });

    openLink('https://example.com');
    expect(openLink.isSupported()).toBe(true);
    expect(app.opened).toEqual(['https://example.com']);
    expect(deviceStorage.setItem.isSupported()).toBe(true);
    expect(deviceStorage.isSupported()).toBe(false);
    await expect(deviceStorage.setItem('key', 'value')).resolves.toEqual({ status: 'updated' });
    expect(put).toHaveBeenCalledWith('key', 'value');
    await expect(requestContact()).rejects.toBe(nativeError);
  });

  it('reports an unsupported method or platform without calling the bridge', async () => {
    const put = vi.fn();
    dispose = init({ webApp: { ...fakeBridge(), platform: 'web', DeviceStorage: { setItem: put } } });
    expect(deviceStorage.setItem.isSupported()).toBe(false);
    expect(() => deviceStorage.setItem('key', 'value')).toThrow(expect.objectContaining({ code: 'method_unsupported' }));
    expect(put).not.toHaveBeenCalled();
    expect(() => requestContact()).toThrow(expect.objectContaining({ method: 'requestContact' }));
    await expect(safeRequestContact()).rejects.toMatchObject({ code: 'method_unsupported' });
  });

  it('distinguishes expected client rejections from SDK errors', async () => {
    const nativeError = { error: { code: 'client.request_contact.refused' } };
    const app = fakeBridge();
    app.requestContact = vi.fn()
      .mockRejectedValueOnce(nativeError)
      .mockRejectedValueOnce(new Error('unexpected'));
    const openCodeReader = vi.fn().mockResolvedValue({ value: 'code' });
    dispose = init({ webApp: { ...app, openCodeReader } });
    await expect(safeRequestContact()).resolves.toEqual({ ok: false, error: nativeError });
    await expect(safeRequestContact()).rejects.toThrow('unexpected');
    await expect(qrScanner.safeOpen(false)).resolves.toEqual({ ok: true, data: { value: 'code' } });
    expect(openCodeReader).toHaveBeenCalledWith(false);
  });

  it('restores unchanged raw init data and resets it with the session', () => {
    const app = fakeBridge();
    const first = init({ webApp: app });
    expect(initData.raw()).toBeUndefined();
    initData.restore();
    expect(initData.raw()).toBe(app.initData);
    expect(initData.unsafe()).toBe(app.initDataUnsafe);

    dispose = init({ webApp: { ...app, initData: 'another%2520value' } });
    first();
    expect(initData.raw()).toBeUndefined();
    expect(initData.unsafe()).toBeUndefined();
    initData.restore();
    expect(initData.raw()).toBe('another%2520value');
  });

  it('publishes button visibility and cleans up on unsubscribe, reinitialization and disposal', () => {
    const app = fakeBridge();
    const off = vi.spyOn(app.BackButton!, 'offClick');
    const first = init({ webApp: app });
    dispose = first;
    expect(backButton.isSupported()).toBe(true);
    expect(backButton.isMounted()).toBe(false);
    expect(() => backButton.show()).toThrow(expect.objectContaining({ code: 'component_not_mounted' }));
    backButton.mount();
    const transitions = vi.fn();
    const stop = backButton.isVisible.subscribe(transitions);
    const click = vi.fn();
    const unsubscribe = backButton.onClick(click);
    backButton.onClick(click);
    backButton.show();
    expect(transitions).toHaveBeenLastCalledWith(true, false);
    unsubscribe();
    app.click();
    expect(click).toHaveBeenCalledTimes(1);

    const secondApp = fakeBridge();
    dispose = init({ webApp: secondApp });
    const secondOff = vi.spyOn(secondApp.BackButton!, 'offClick');
    expect(backButton.isMounted()).toBe(false);
    backButton.mount();
    backButton.onClick(click);
    first();
    app.click();
    secondApp.click();
    expect(off).toHaveBeenCalledTimes(2);
    expect(click).toHaveBeenCalledTimes(2);
    dispose();
    dispose();
    expect(secondOff).toHaveBeenCalledTimes(1);
    expect(isInitialized()).toBe(false);
    expect(launchParams()).toBeUndefined();
    expect(backButton.isVisible()).toBe(false);
    stop();
  });

  it('unmounts only the requested component and stops its event listeners', () => {
    const app = fakeBridge();
    const enableClosingConfirmation = vi.fn(function (this: MaxWebApp) {
      expect(this.initData).toBe(app.initData);
    });
    const disableClosingConfirmation = vi.fn();
    dispose = init({ webApp: { ...app, enableClosingConfirmation, disableClosingConfirmation } });
    backButton.mount();
    const click = vi.fn();
    const unsubscribe = backButton.onClick(click);
    closingBehavior.mount();
    closingBehavior.enableConfirmation();
    expect(closingBehavior.isConfirmationEnabled()).toBe(true);
    backButton.unmount();
    unsubscribe();
    app.click();
    expect(click).not.toHaveBeenCalled();
    expect(backButton.isMounted()).toBe(false);
    expect(closingBehavior.isMounted()).toBe(true);
    closingBehavior.unmount();
    closingBehavior.mount();
    expect(closingBehavior.isConfirmationEnabled()).toBe(true);
    closingBehavior.disableConfirmation();
    expect(closingBehavior.isConfirmationEnabled()).toBe(false);
    expect(enableClosingConfirmation).toHaveBeenCalledTimes(1);
    expect(disableClosingConfirmation).toHaveBeenCalledTimes(1);
  });

  it('ignores stale viewport results after a newer request or a session replacement', async () => {
    const old = Promise.withResolvers<ViewportSize>();
    const recent = Promise.withResolvers<ViewportSize>();
    const afterDispose = Promise.withResolvers<ViewportSize>();
    const getViewportSize = vi.fn().mockResolvedValueOnce({ width: '200', height: '400' })
      .mockReturnValueOnce(old.promise).mockReturnValueOnce(recent.promise)
      .mockReturnValueOnce(afterDispose.promise);
    dispose = init({ webApp: { ...fakeBridge(), getViewportSize } });
    await expect(viewport.refresh()).rejects.toMatchObject({ code: 'component_not_mounted' });
    await Promise.all([viewport.mount(), viewport.mount()]);
    expect(getViewportSize).toHaveBeenCalledTimes(1);
    expect(viewport.width()).toBe('200');
    expect(viewport.height()).toBe('400');

    const first = viewport.refresh();
    const second = viewport.refresh();
    const result = { width: '500', height: '700' };
    recent.resolve(result);
    await expect(second).resolves.toBe(result);
    old.resolve({ width: '300', height: '500' });
    await first;
    expect(viewport.width()).toBe(result.width);
    expect(viewport.height()).toBe(result.height);

    const third = viewport.refresh();
    dispose = init({ webApp: fakeBridge() });
    afterDispose.resolve(result);
    await third;
    expect(viewport.isMounted()).toBe(false);
    expect(viewport.width()).toBeUndefined();
  });

  it('does not publish an initial viewport response after unmount and remount', async () => {
    const response = Promise.withResolvers<ViewportSize>();
    const getViewportSize = vi.fn().mockReturnValueOnce(response.promise)
      .mockResolvedValueOnce({ width: '200', height: '400' });
    dispose = init({ webApp: { ...fakeBridge(), getViewportSize } });
    const oldMount = viewport.mount();
    await Promise.resolve();
    viewport.unmount();
    await viewport.mount();
    response.resolve({ width: '900', height: '700' });
    await oldMount;
    expect(viewport.width()).toBe('200');
    expect(viewport.height()).toBe('400');
  });
});
