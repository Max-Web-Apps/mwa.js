import { clientError } from '../errors.js';
import type { SendRequest } from '../request.js';
import type { NfcInfo, NfcManager } from '../types.js';

export function createNfcManager(request: SendRequest): NfcManager {
  let nfc: NfcInfo = { available: false, enabled: false, accessRevoked: false };
  let inited = false;
  let pending: Promise<NfcInfo> | undefined;
  const checkNfc = (operation: string) => {
    if (!inited) throw clientError(operation + '.not_inited');
    if (!nfc.available) throw clientError(operation + '.not_supported');
  };

  return {
    get isInited() { return inited; },
    async init() {
      pending ??= request('WebAppNfcGetInfo').then(info => {
        nfc = { ...nfc, ...info };
        inited = true;
        return { ...nfc };
      }).finally(() => { pending = undefined; });
      return pending;
    },
    async openSystemSettings() {
      checkNfc('nfc_open_system_settings');
      if (nfc.enabled) throw clientError('nfc_open_system_settings.permission_denied');
      return request('WebAppNfcOpenSystemSettings');
    },
    async emulateNfcTag(nfctag) {
      checkNfc('nfc_emulate_nfc_tag');
      if (!nfc.enabled) throw clientError('nfc_emulate_nfc_tag.not_enabled');
      if (nfc.accessRevoked) throw clientError('nfc_emulate_nfc_tag.access_revoked');
      return request('WebAppNfcEmulateNfcTag', { nfctag });
    },
  };
}
