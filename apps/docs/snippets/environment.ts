import { init, isMMA } from '@mwa.js/sdk';

export function connect() {
  if (isMMA()) return init();
  return undefined;
}

export function connectIframe() {
  return init({ targetOrigin: 'https://web.max.ru' });
}
