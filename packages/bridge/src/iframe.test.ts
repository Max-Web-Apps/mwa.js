import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { getWebApp } from './index.js';

afterEach(() => vi.unstubAllGlobals());

function iframe(origin = 'https://web.max.ru') {
  const browser = new Window({ url: 'https://app.example/#WebAppData=query_id%3Dfixture&WebAppPlatform=web' });
  const parent = { postMessage: vi.fn() };
  Object.defineProperty(browser, 'top', { value: parent });
  Object.defineProperty(browser, 'parent', { value: parent });
  vi.stubGlobal('window', browser);
  const app = getWebApp({ targetOrigin: origin })!;
  const message = (data: unknown, source: unknown = parent, sender = origin) => {
    browser.dispatchEvent(new browser.MessageEvent('message', { data, source: source as never, origin: sender }));
  };
  return { browser, parent, app, message };
}

describe('iframe transport', () => {
  it('correlates a parent response and rejects unrelated windows and origins', async () => {
    const { app, parent, message } = iframe();
    const promise = app.getViewportSize!();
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
    expect(() => iframe(value)).toThrow();
  });
  it('reports conflicting origin settings', () => {
    iframe();
    expect(() => getWebApp({ targetOrigin: 'https://other.max.ru' })).toThrow(expect.objectContaining({ code: 'configuration_conflict' }));
  });
});
