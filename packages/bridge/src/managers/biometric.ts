import { clientError } from '../errors.js';
import type { SendRequest } from '../request.js';
import type { BiometricManager, BiometryInfo } from '../types.js';

export function createBiometricManager(request: SendRequest): BiometricManager {
  let biometric: BiometryInfo = {
    available: false, type: ['unknown'], accessRequested: false, accessGranted: false, tokenSaved: false, deviceId: null,
  };
  let inited = false;
  let pending: Promise<BiometryInfo> | undefined;
  const checkBiometric = (operation: string) => {
    if (!inited) throw clientError(operation + '.not_inited');
    if (!biometric.available) throw clientError(operation + '.not_supported');
  };
  const snapshot = () => ({ ...biometric, type: [...biometric.type] });

  return {
    get isInited() { return inited; },
    get isBiometricAvailable() { return biometric.available; },
    get isAccessRequested() { return biometric.accessRequested; },
    get isAccessGranted() { return biometric.accessGranted; },
    get isBiometricTokenSaved() { return biometric.tokenSaved; },
    get biometricType() { return [...biometric.type]; },
    get deviceId() { return biometric.deviceId; },
    async init() {
      if (inited) return snapshot();
      pending ??= request('WebAppBiometryGetInfo').then(info => {
        biometric = { ...biometric, ...info };
        inited = true;
        return snapshot();
      }).finally(() => { pending = undefined; });
      return pending;
    },
    async requestAccess(reason) {
      checkBiometric('biometry_request_access');
      if (biometric.accessRequested) return snapshot();
      const result = await request('WebAppBiometryRequestAccess', { reason });
      biometric = { ...biometric, ...result };
      return snapshot();
    },
    async authenticate(reason) {
      checkBiometric('biometry_request_auth');
      if (!biometric.accessGranted) throw clientError('biometry_request_auth.permission_denied');
      if (!biometric.tokenSaved) throw clientError('biometry_request_auth.not_found');
      return request('WebAppBiometryRequestAuth', { reason });
    },
    async updateBiometricToken(token, reason) {
      checkBiometric('biometry_update_token');
      if (!biometric.accessGranted) throw clientError('biometry_update_token.permission_denied');
      const result = await request('WebAppBiometryUpdateToken', { token, reason });
      biometric = { ...biometric, tokenSaved: result.status === 'updated' };
      return result;
    },
    async openSettings() {
      checkBiometric('biometry_open_settings');
      if (biometric.accessGranted) throw clientError('biometry_open_settings.permission_denied');
      return request('WebAppBiometryOpenSettings');
    },
  };
}
