import { Window } from 'happy-dom';
import { expect, vi } from 'vitest';
import { createWebApp, type MaxPlatform } from '../src/index.js';

export function receiver(browser: Window) {
  return (browser as unknown as { WebApp: { sendEvent(name: string, json?: string): unknown } }).WebApp;
}

export function native(platform: MaxPlatform | null = 'android') {
  const hash = new URLSearchParams({ WebAppData: 'query_id=test&start_param=a%2Bb', WebAppVersion: '26.20.0' });
  if (platform) hash.set('WebAppPlatform', platform);
  const browser = new Window({ url: 'https://app.example/#' + hash });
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
