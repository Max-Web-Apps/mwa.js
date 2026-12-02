import type { SendRequest } from '../request.js';
import type { DeviceStorage } from '../types.js';

export function createStorage(request: SendRequest, kind: 'DeviceStorage' | 'SecureStorage'): DeviceStorage {
  return {
    setItem: (key, value) => request(`WebApp${kind}SaveKey`, { key, value }),
    getItem: key => request(`WebApp${kind}GetKey`, { key }),
    removeItem: key => request(`WebApp${kind}SaveKey`, { key, value: null }),
    clear: () => request(`WebApp${kind}Clear`),
  };
}
