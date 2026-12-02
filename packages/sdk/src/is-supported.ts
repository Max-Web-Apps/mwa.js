import { supports, type MaxMethod } from '@mwa.js/bridge';

import { MethodUnsupportedError } from './errors.js';
import { getSession, getState, type Session } from './globals.js';

export function isSupported(...methods: MaxMethod[]): boolean {
  const { session } = getState();
  return !!session && methods.every(method => supports(method, session.webApp));
}

export function withIsSupported<Args extends unknown[], T>(operation: (...args: Args) => T, method: MaxMethod) {
  return Object.assign(operation, { isSupported: () => isSupported(method) });
}

export function assertSupported(session: Session, ...methods: MaxMethod[]): void {
  for (const method of methods) {
    if (!supports(method, session.webApp)) throw new MethodUnsupportedError(method);
  }
}

export function requireMethod(method: MaxMethod): Session {
  const session = getSession();
  assertSupported(session, method);
  return session;
}
