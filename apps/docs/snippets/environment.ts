import { init, isMWA } from '@mwa.js/sdk';

export function connect() {
  if (isMWA()) return init();
  return undefined;
}

export function connectIframe() {
  return init({ targetOrigin: 'https://web.max.ru' });
}
