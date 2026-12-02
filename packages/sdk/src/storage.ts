import { getSession } from './globals.js';
import { isSupported, withIsSupported } from './is-supported.js';
import { invoke } from './method.js';

export function createStorage(manager: 'DeviceStorage' | 'SecureStorage') {
  return {
    isSupported: () => isSupported(`${manager}.setItem`, `${manager}.getItem`, `${manager}.removeItem`, `${manager}.clear`),
    setItem: withIsSupported((key: string, value: string) => {
      const session = getSession();
      const storage = session.webApp[manager];
      return invoke(session, `${manager}.setItem`, storage, storage?.setItem, key, value);
    }, `${manager}.setItem`),
    getItem: withIsSupported((key: string) => {
      const session = getSession();
      const storage = session.webApp[manager];
      return invoke(session, `${manager}.getItem`, storage, storage?.getItem, key);
    }, `${manager}.getItem`),
    removeItem: withIsSupported((key: string) => {
      const session = getSession();
      const storage = session.webApp[manager];
      return invoke(session, `${manager}.removeItem`, storage, storage?.removeItem, key);
    }, `${manager}.removeItem`),
    clear: withIsSupported(() => {
      const session = getSession();
      const storage = session.webApp[manager];
      return invoke(session, `${manager}.clear`, storage, storage?.clear);
    }, `${manager}.clear`),
  };
}
