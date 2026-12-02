import { webAppMethod } from '../../method.js';
import { safeOperation } from '../../result.js';

export const requestContact = webAppMethod('requestContact');
export const safeRequestContact = Object.assign(
  () => safeOperation(requestContact),
  { isSupported: requestContact.isSupported },
);
