import { MaxBridgeError } from './errors.js';
import { isPayload, type BridgeEnvironment, type NativeReceiver, type Payload } from './types/transport.js';

type Receive = (name: string, data: Payload) => void;

function parse(json: string): unknown {
  try { return JSON.parse(json); }
  catch { return undefined; }
}

export function installWindowHooks(environment: BridgeEnvironment, receive: Receive): () => void {
  const { host } = environment;
  if (environment.kind === 'iframe') {
    const { targetOrigin } = environment;
    const parent = host.parent;
    const handler = (event: MessageEvent) => {
      if (event.source !== parent || event.origin !== targetOrigin || typeof event.data !== 'string') return;
      const message = parse(event.data);
      if (!isPayload(message) || typeof message.type !== 'string') return;
      const { type, ...data } = message;
      receive(type, data);
    };
    host.addEventListener('message', handler);
    return () => host.removeEventListener('message', handler);
  }

  const descriptor = Object.getOwnPropertyDescriptor(host, 'WebApp');
  const existing = host.WebApp;
  const holder = (existing ?? {}) as { sendEvent?: NativeReceiver };
  const previous = Object.getOwnPropertyDescriptor(holder, 'sendEvent');
  const previousCallback = holder.sendEvent;
  const handler: NativeReceiver = (name, json = '{}') => {
    const data = parse(json);
    if (isPayload(data)) receive(name, data);
    return previousCallback?.call(holder, name, json);
  };
  const restoreCallback = () => {
    const current = Object.getOwnPropertyDescriptor(holder, 'sendEvent');
    if (current?.value !== handler || !current.configurable) return;
    if (previous) Object.defineProperty(holder, 'sendEvent', previous);
    else Reflect.deleteProperty(holder, 'sendEvent');
  };

  try {
    Object.defineProperty(holder, 'sendEvent', { value: handler, writable: true, configurable: true });
    if (!existing) Object.defineProperty(host, 'WebApp', { value: holder, writable: true, configurable: true });
  } catch (cause) {
    restoreCallback();
    throw new MaxBridgeError('callback_unavailable', 'Cannot install MAX callback.', { cause });
  }
  return () => {
    const current = Object.getOwnPropertyDescriptor(holder, 'sendEvent');
    if (current?.value !== handler) return;
    restoreCallback();
    const currentHost = Object.getOwnPropertyDescriptor(host, 'WebApp');
    if (!existing && currentHost?.value === holder && currentHost.configurable) {
      if (descriptor) Object.defineProperty(host, 'WebApp', descriptor);
      else Reflect.deleteProperty(host, 'WebApp');
    }
  };
}
