import { MaxBridgeError } from './errors.js';
import type { BridgeEnvironment, Payload } from './types/transport.js';

export function createSender(environment: BridgeEnvironment) {
  const { host } = environment;
  return (name: string, data: Payload): void => {
    try {
      if (environment.kind === 'iframe') {
        host.parent.postMessage(JSON.stringify({ ...data, type: name }), environment.targetOrigin);
      } else {
        host.WebViewHandler!.postEvent(name, JSON.stringify(data));
      }
    } catch (cause) {
      throw new MaxBridgeError('send_failed', 'MAX command failed.', { cause });
    }
  };
}
