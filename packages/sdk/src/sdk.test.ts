import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  backButton, deviceStorage, init, isInitialized, launchParams, openLink, requestContact, supports,
  viewport, type MaxBackButton, type MaxWebApp, type ViewportSize,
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
    initData: 'fake',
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
    expect(() => init()).toThrow(expect.objectContaining({ code: 'max_environment_unavailable' }));
    expect(() => openLink('https://example.com')).toThrow(expect.objectContaining({ code: 'sdk_not_initialized' }));
  });

  it('uses the original receiver, parameters, return values and rejected values', async () => {
    const app = fakeBridge();
    const nativeError = { error: { code: 'client.request_contact.refused' } };
    app.requestContact = () => Promise.reject(nativeError);
    const put = vi.spyOn(app.DeviceStorage!, 'setItem');
    dispose = init({ webApp: app });

    openLink('https://example.com');
    expect(app.opened).toEqual(['https://example.com']);
    expect(supports('DeviceStorage.setItem')).toBe(true);
    await expect(deviceStorage.setItem('key', 'value')).resolves.toEqual({ status: 'updated' });
    expect(put).toHaveBeenCalledWith('key', 'value');
    await expect(requestContact()).rejects.toBe(nativeError);
  });

  it('reports an unsupported method or platform without calling the bridge', () => {
    const put = vi.fn();
    dispose = init({ webApp: { ...fakeBridge(), platform: 'web', DeviceStorage: { setItem: put } } });
    expect(() => deviceStorage.setItem('key', 'value')).toThrow(expect.objectContaining({ code: 'method_unavailable' }));
    expect(put).not.toHaveBeenCalled();
    expect(() => requestContact()).toThrow(expect.objectContaining({ method: 'requestContact' }));
  });

  it('publishes button visibility and cleans up on unsubscribe, reinitialization and disposal', () => {
    const app = fakeBridge();
    const off = vi.spyOn(app.BackButton!, 'offClick');
    const first = init({ webApp: app });
    dispose = first;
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

  it('ignores stale viewport results after a newer request or a session replacement', async () => {
    const old = Promise.withResolvers<ViewportSize>();
    const recent = Promise.withResolvers<ViewportSize>();
    const afterDispose = Promise.withResolvers<ViewportSize>();
    const getViewportSize = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(recent.promise)
      .mockReturnValueOnce(afterDispose.promise);
    dispose = init({ webApp: { ...fakeBridge(), getViewportSize } });

    const first = viewport.refresh();
    const second = viewport.refresh();
    const result = { width: '500', height: '700' };
    recent.resolve(result);
    await expect(second).resolves.toBe(result);
    old.resolve({ width: '300', height: '500' });
    await first;
    expect(viewport.size()).toEqual(result);

    const third = viewport.refresh();
    dispose = init({ webApp: fakeBridge() });
    afterDispose.resolve(result);
    await third;
    expect(viewport.size()).toBeUndefined();
  });
});
