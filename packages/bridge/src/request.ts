import type { RequestArguments, RequestCommand, RequestResult } from './commands.js';
import { clientError, MaxBridgeError } from './errors.js';
import { requestSpecs } from './request-specs.js';
import type { Payload } from './types/transport.js';

export type SendRequest = ReturnType<typeof createRequests>['request'];

function timeoutError(command: RequestCommand) {
  const operation = command.slice(6).match(/[A-Z][a-z]*/g)?.join('_').toLowerCase();
  return clientError(operation + '.request_timeout');
}

export function createRequests(
  send: (name: string, data: Payload) => void,
  install: () => void,
  release: () => void,
  queryId: string | undefined,
) {
  const pending = new Map<string, (result: Payload) => void>();
  const prefix = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random();
  let counter = 0;

  return {
    get size() { return pending.size; },
    request<Args extends RequestArguments>(...args: Args): Promise<RequestResult<Args[0]>> {
      const [command, payload, options] = args;
      const spec = requestSpecs[command];
      const timeout = options?.timeout ?? spec.timeout ?? 10000;
      if (!Number.isFinite(timeout) || timeout < 0 || timeout > 2147483647) {
        return Promise.reject(new MaxBridgeError('invalid_timeout', 'Expected a timeout between 0 and 2147483647 ms.'));
      }
      const signal = options?.signal;
      if (signal?.aborted) return Promise.reject(signal.reason);

      return new Promise((resolve, reject) => {
        const requestId = prefix + '-' + ++counter;
        const data = { ...payload, ...(spec.queryId ? { queryId } : {}), requestId };
        const cleanup = () => {
          if (!pending.delete(requestId)) return false;
          clearTimeout(timer);
          signal?.removeEventListener('abort', abort);
          release();
          return true;
        };
        const fail = (error: unknown) => {
          if (cleanup()) reject(error);
        };
        const abort = () => fail(signal?.reason);
        const timer = setTimeout(() => fail(timeoutError(command)), timeout);
        pending.set(requestId, result => {
          if (!cleanup()) return;
          if ('error' in result) reject(result);
          else if (!spec.validate(result, data)) reject(new MaxBridgeError('invalid_response', 'Malformed MAX response for ' + command));
          else resolve(result as RequestResult<Args[0]>);
        });

        try {
          signal?.addEventListener('abort', abort, { once: true });
          install();
          if (pending.has(requestId)) send(command, data);
          else release();
        } catch (error) {
          fail(error);
        }
      });
    },
    receive(requestId: string, result: Payload): void {
      pending.get(requestId)?.(result);
    },
  };
}
