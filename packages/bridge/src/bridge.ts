import type { PostEventArguments } from './commands.js';
import { detectEnvironment, explicitOrigin, getHostWindow } from './env.js';
import { MaxBridgeError, MaxLaunchParamsError } from './errors.js';
import { createEvents } from './events.js';
import { readLaunchParams } from './launch-params.js';
import { createSender } from './post-event.js';
import { createRequests } from './request.js';
import type { BridgeOptions, LaunchParams, MaxWebApp } from './types.js';
import type { BridgeEnvironment, Payload } from './types/transport.js';
import { installWindowHooks } from './window-hooks.js';

function createBridge(environment: BridgeEnvironment, params: LaunchParams) {
  let restore: (() => void) | undefined;
  const release = () => {
    if (requests.size || events.size) return;
    const uninstall = restore;
    restore = undefined;
    uninstall?.();
  };
  const receive = (name: string, payload: Payload) => {
    if (!/^WebApp[A-Za-z0-9]+$/.test(name)) return;
    if (Object.hasOwn(payload, 'requestId')) {
      const { requestId, ...result } = payload;
      if (typeof requestId === 'string') requests.receive(requestId, result);
    } else {
      events.receive(name);
    }
  };
  const install = () => { restore ??= installWindowHooks(environment, receive); };
  const send = createSender(environment);
  const postEvent = (...[command, payload]: PostEventArguments) => send(command, payload);
  const requests = createRequests(send, install, release, params.initDataUnsafe?.query_id);
  const events = createEvents(install, release);
  return { environment, params, postEvent, request: requests.request, subscribe: events.subscribe };
}

// The v1 facade stored numeric IDs and cannot be reused by v2.
const bridgeKey = Symbol.for('@mwa.js/bridge@2/runtime');
type SharedBridge = ReturnType<typeof createBridge> & { webApp?: MaxWebApp };
type HostWithBridge = Window & { [bridgeKey]?: SharedBridge };

export function getBridge(options: BridgeOptions = {}): SharedBridge | undefined {
  const host = getHostWindow();
  if (!host) return undefined;
  const shared = host as HostWithBridge;
  const existing = shared[bridgeKey];
  if (existing) {
    if (options.targetOrigin && existing.environment.kind === 'iframe'
      && explicitOrigin(options.targetOrigin) !== existing.environment.targetOrigin) {
      throw new MaxBridgeError('configuration_conflict', 'The MAX parent origin is already configured.');
    }
    return existing;
  }

  let params: LaunchParams | undefined;
  try { params = readLaunchParams(host); } catch (error) {
    if (error instanceof MaxLaunchParamsError) return undefined;
    throw error;
  }
  if (!params) return undefined;
  const environment = detectEnvironment(host, options.targetOrigin);
  if (!environment) return undefined;
  return shared[bridgeKey] = createBridge(environment, params);
}
