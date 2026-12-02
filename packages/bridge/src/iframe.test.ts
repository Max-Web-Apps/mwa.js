import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, isMMA, onEvent, postEvent, request, retrieveRawInitData } from './index.js';

afterEach(() => vi.unstubAllGlobals());

function iframe(origin = 'https://web.max.ru') {
  const browser = new Window({ url: 'https://app.example/#WebAppData=query_id%3Dfixture&WebAppPlatform=web' });
  const parent = { postMessage: vi.fn() };
  Object.defineProperty(browser, 'top', { value: parent });
  Object.defineProperty(browser, 'parent', { value: parent });
  vi.stubGlobal('window', browser);
  const message = (data: unknown, source: unknown = parent, sender = origin) => {
    browser.dispatchEvent(new browser.MessageEvent('message', { data, source: source as never, origin: sender }));
  };
  return { browser, parent, message, app: () => createWebApp({ targetOrigin: origin })! };
}

describe('iframe transport', () => {
  it('correlates a parent response and rejects unrelated windows and origins', async () => {
    const { parent, message } = iframe();
    const promise = request('WebAppGetViewportSize', undefined, { targetOrigin: 'https://web.max.ru' });
    const [json, target] = parent.postMessage.mock.calls[0]!;
    expect(target).toBe('https://web.max.ru');
    const outgoing = JSON.parse(json);
    expect(outgoing.type).toBe('WebAppGetViewportSize');
    const response = JSON.stringify({ type: 'WebAppResult', requestId: outgoing.requestId, width: '800', height: '600' });
    message(response, {}, 'https://web.max.ru');
    message(response, parent, 'https://web.max.ru.evil.example');
    message('{broken');
    message(response);
    await expect(promise).resolves.toEqual({ width: '800', height: '600' });
  });
  it.each(['*', 'http://web.max.ru', 'https://web.max.ru.evil.example', 'https://web.max.ru/path'])('rejects invalid origin %s', value => {
    const { app } = iframe(value);
    expect(app).toThrow(expect.objectContaining({ code: 'invalid_target_origin' }));
  });
  it('reports conflicting origin settings', () => {
    iframe().app();
    expect(() => createWebApp({ targetOrigin: 'https://other.max.ru' })).toThrow(expect.objectContaining({ code: 'configuration_conflict' }));
  });
  it('shares the explicitly configured iframe transport with the facade', async () => {
    const { browser, parent, message, app } = iframe();
    const add = vi.spyOn(browser, 'addEventListener');
    const remove = vi.spyOn(browser, 'removeEventListener');
    const listener = vi.fn();
    expect(isMMA()).toBe(false);
    expect(retrieveRawInitData()).toBe('query_id=fixture');

    const facade = createWebApp({ targetOrigin: 'https://web.max.ru/' });
    expect(isMMA()).toBe(true);
    expect(facade).toBe(app());
    const stop = onEvent('WebAppBackButtonPressed', listener);
    postEvent('WebAppSetupBackButton', { isVisible: true });
    expect(parent.postMessage).toHaveBeenLastCalledWith(
      '{"isVisible":true,"type":"WebAppSetupBackButton"}', 'https://web.max.ru',
    );

    const result = request('WebAppGetViewportSize');
    const [json] = parent.postMessage.mock.lastCall!;
    const { requestId } = JSON.parse(json);
    expect(add.mock.calls.filter(([name]) => name === 'message')).toHaveLength(1);
    message('{"type":"WebAppBackButtonPressed"}', {});
    message('{"type":"WebAppBackButtonPressed"}', parent, 'https://else.max.ru');
    message({ type: 'WebAppBackButtonPressed' });
    message(JSON.stringify({ type: 'WebAppBackButtonPressed', requestId: 'stale' }));
    expect(listener).not.toHaveBeenCalled();
    message('{"type":"WebAppBackButtonPressed"}');
    expect(listener).toHaveBeenCalledTimes(1);

    stop();
    stop();
    expect(remove.mock.calls.filter(([name]) => name === 'message')).toHaveLength(0);
    message(JSON.stringify({ type: 'WebAppResult', requestId, width: '800', height: '600' }));
    await expect(result).resolves.toEqual({ width: '800', height: '600' });
    expect(remove.mock.calls.filter(([name]) => name === 'message')).toHaveLength(1);
  });
});
