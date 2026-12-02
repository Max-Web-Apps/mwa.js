import { MaxBridgeError } from './errors.js';
import type { BridgeEnvironment, HostWindow } from './types/transport.js';

export function getHostWindow(): HostWindow | undefined {
  return typeof window === 'undefined' ? undefined : window;
}

function maxOrigin(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port
      && /\.(max|oneme)\.ru$/.test(url.hostname)) return url.origin;
  } catch { /* Report a stable configuration error below. */ }
  throw new MaxBridgeError('invalid_target_origin', 'Expected an HTTPS MAX client origin.');
}

export function explicitOrigin(value: string): string {
  const origin = maxOrigin(value);
  if (value !== origin && value !== origin + '/') {
    throw new MaxBridgeError('invalid_target_origin', 'Expected an origin without a path.');
  }
  return origin;
}

export function detectEnvironment(host: HostWindow, targetOrigin?: string): BridgeEnvironment | undefined {
  if (host.self === host.top) {
    return typeof host.WebViewHandler?.postEvent === 'function' ? { host, kind: 'webview' } : undefined;
  }
  if (targetOrigin) return { host, kind: 'iframe', targetOrigin: explicitOrigin(targetOrigin) };
  const parentOrigin = host.location.ancestorOrigins?.[0] || host.document.referrer;
  if (!parentOrigin) return undefined;
  try {
    return { host, kind: 'iframe', targetOrigin: maxOrigin(parentOrigin) };
  } catch {
    return undefined;
  }
}
