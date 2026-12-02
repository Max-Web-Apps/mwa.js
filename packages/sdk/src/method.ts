import type { MaxMethod, MaxWebApp } from '@mwa.js/bridge';

import { MethodUnsupportedError } from './errors.js';
import { getSession, type Session } from './globals.js';
import { assertSupported, withIsSupported } from './is-supported.js';

type WebAppMethod = Exclude<MaxMethod, `${string}.${string}`>;

export function invoke<Args extends unknown[], T>(
  session: Session,
  method: MaxMethod,
  receiver: object | undefined,
  fn: ((...args: Args) => T) | undefined,
  ...args: Args
): T {
  if (!fn) throw new MethodUnsupportedError(method);
  assertSupported(session, method);
  return fn.apply(receiver, args);
}

export function webAppMethod<Method extends WebAppMethod>(method: Method) {
  type Fn = NonNullable<MaxWebApp[Method]>;
  return withIsSupported((...args: Parameters<Fn>): ReturnType<Fn> => {
    const session = getSession();
    const implementation = session.webApp[method] as ((...args: Parameters<Fn>) => ReturnType<Fn>) | undefined;
    return invoke(session, method, session.webApp, implementation, ...args);
  }, method);
}
