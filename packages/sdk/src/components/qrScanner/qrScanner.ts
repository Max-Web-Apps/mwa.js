import { webAppMethod } from '../../method.js';
import { safeOperation } from '../../result.js';

const open = webAppMethod('openCodeReader');

export const qrScanner = {
  isSupported: open.isSupported,
  open,
  safeOpen: Object.assign(
    (fileSelect?: boolean) => safeOperation(() => open(fileSelect)),
    { isSupported: open.isSupported },
  ),
};
