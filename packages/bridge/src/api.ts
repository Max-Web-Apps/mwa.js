import { getBridge } from './bridge.js';
import type { EventListener, EventName, PostEventArguments, RequestArguments, RequestResult } from './commands.js';
import { MaxEnvironmentError } from './errors.js';
import type { BridgeOptions, MaxWebApp } from './types.js';

function requireBridge(options?: BridgeOptions) {
  const bridge = getBridge(options);
  if (!bridge) throw new MaxEnvironmentError();
  return bridge;
}

/** Detects a launch context. This check does not authenticate the user. */
export function isMWA(webApp?: MaxWebApp): boolean {
  return Boolean(webApp ? webApp.initData : getBridge()?.params.initData);
}

/** @deprecated Use {@link isMWA} instead. */
export const isMMA = isMWA;

/** Sends a MAX command that has no reply. */
export function postEvent(...args: PostEventArguments): void {
  requireBridge(args[2]).postEvent(...args);
}

/** Sends a MAX command and waits for the reply matching its requestId. */
export async function request<Args extends RequestArguments>(...args: Args): Promise<RequestResult<Args[0]>> {
  return requireBridge(args[2]).request<Args>(...args);
}

/** Subscribes to an unsolicited event and returns an idempotent unsubscribe function. */
export function onEvent<Name extends EventName>(
  name: Name,
  listener: EventListener<Name>,
  options?: BridgeOptions,
): () => void {
  return requireBridge(options).subscribe(name, listener);
}
