import type { BiometricManager, BiometryInfo, NfcInfo, NfcManager, PermissionsInfo, PermissionsManager, MediaPermission } from './types.js';

type Query = <T>(name: string, data?: Record<string, unknown>, timeout?: number) => Promise<T>;
function fail(code: string): never { throw { error: { code: 'client.' + code } }; }

export function createManagers(query: Query, platform: string | undefined) {
  let biometric: BiometryInfo = {
    available: false, type: ['unknown'], accessRequested: false, accessGranted: false, tokenSaved: false, deviceId: null,
  };
  let biometricInited = false;
  let biometricPending: Promise<BiometryInfo> | undefined;
  const checkBiometric = (operation: string) => {
    if (!biometricInited) fail(operation + '.not_inited');
    if (!biometric.available) fail(operation + '.not_supported');
  };
  const biometricSnapshot = () => ({ ...biometric, type: [...biometric.type] });
  const BiometricManager: BiometricManager = {
    get isInited() { return biometricInited; },
    get isBiometricAvailable() { return biometric.available; },
    get isAccessRequested() { return biometric.accessRequested; },
    get isAccessGranted() { return biometric.accessGranted; },
    get isBiometricTokenSaved() { return biometric.tokenSaved; },
    get biometricType() { return [...biometric.type]; },
    get deviceId() { return biometric.deviceId; },
    async init() {
      if (biometricInited) return biometricSnapshot();
      biometricPending ??= query<BiometryInfo>('WebAppBiometryGetInfo').then(info => {
        biometric = { ...biometric, ...info };
        biometricInited = true;
        return biometricSnapshot();
      }).finally(() => { biometricPending = undefined; });
      return biometricPending;
    },
    async requestAccess(reason) {
      checkBiometric('biometry_request_access');
      if (biometric.accessRequested) return biometricSnapshot();
      const result = await query<BiometryInfo>('WebAppBiometryRequestAccess', { reason }, 60000);
      biometric = { ...biometric, ...result };
      return biometricSnapshot();
    },
    async authenticate(reason) {
      checkBiometric('biometry_request_auth');
      if (!biometric.accessGranted) fail('biometry_request_auth.permission_denied');
      if (!biometric.tokenSaved) fail('biometry_request_auth.not_found');
      return query('WebAppBiometryRequestAuth', { reason }, 60000);
    },
    async updateBiometricToken(token, reason) {
      checkBiometric('biometry_update_token');
      if (!biometric.accessGranted) fail('biometry_update_token.permission_denied');
      const result = await query<{ status: 'updated' | 'removed' }>('WebAppBiometryUpdateToken', { token, reason }, 60000);
      biometric = { ...biometric, tokenSaved: result.status === 'updated' };
      return result;
    },
    async openSettings() {
      checkBiometric('biometry_open_settings');
      if (biometric.accessGranted) fail('biometry_open_settings.permission_denied');
      return query('WebAppBiometryOpenSettings', {}, 60000);
    },
  };
  let nfc: NfcInfo = { available: false, enabled: false, accessRevoked: false };
  let nfcInited = false;
  let nfcPending: Promise<NfcInfo> | undefined;
  const checkNfc = (operation: string) => {
    if (!nfcInited) fail(operation + '.not_inited');
    if (!nfc.available) fail(operation + '.not_supported');
  };
  const NfcManager: NfcManager = {
    get isInited() { return nfcInited; },
    async init() {
      nfcPending ??= query<NfcInfo>('WebAppNfcGetInfo').then(info => {
        nfc = { ...nfc, ...info };
        nfcInited = true;
        return { ...nfc };
      }).finally(() => { nfcPending = undefined; });
      return nfcPending;
    },
    async openSystemSettings() {
      checkNfc('nfc_open_system_settings');
      if (nfc.enabled) fail('nfc_open_system_settings.permission_denied');
      return query('WebAppNfcOpenSystemSettings');
    },
    async emulateNfcTag(nfctag) {
      checkNfc('nfc_emulate_nfc_tag');
      if (!nfc.enabled) fail('nfc_emulate_nfc_tag.not_enabled');
      if (nfc.accessRevoked) fail('nfc_emulate_nfc_tag.access_revoked');
      return query('WebAppNfcEmulateNfcTag', { nfctag }, 30000);
    },
  };
  const emptyPermission = () => ({
    available: false, systemAccessGranted: false, systemAccessRequested: false,
    appAccessGranted: false, appAccessRequested: false,
  });
  let permissions: PermissionsInfo = { camera: emptyPermission(), mic: emptyPermission() };
  let permissionsInited = false;
  let permissionsPending: Promise<PermissionsInfo> | undefined;
  const refused = new Set<string>();
  const snapshot = () => ({ camera: { ...permissions.camera }, mic: { ...permissions.mic } });
  const update = (info: PermissionsInfo) => {
    permissions = {
      camera: { ...permissions.camera, ...info.camera },
      mic: { ...permissions.mic, ...info.mic },
    };
  };
  const checkPermissions = (operation: string) => {
    if (!permissionsInited) fail(operation + '.not_inited');
  };
  const settings = async (kind: 'max' | 'system') => {
    const operation = kind === 'max' ? 'permissions_open_max_settings' : 'permissions_open_settings';
    checkPermissions(operation);
    const entries = [permissions.camera, permissions.mic].filter(info => platform === 'web' || info.available);
    const granted = kind === 'max' ? 'appAccessGranted' : 'systemAccessGranted';
    if (entries.length && entries.every(info => info[granted])) fail(operation + '.already_enabled');
    if (refused.has(kind)) fail(operation + '.refused');
    try {
      return await query('WebAppPermissionsOpen' + (kind === 'max' ? 'Max' : 'System') + 'Settings', {}, 60000);
    } catch (error) {
      if ((error as { error?: { code?: string } })?.error?.code?.endsWith('.refused')) refused.add(kind);
      throw error;
    }
  };
  const PermissionsManager: PermissionsManager = {
    get isInited() { return permissionsInited; },
    get isCameraAvailable() { return permissions.camera.available; },
    get isCameraSystemAccessGranted() { return permissions.camera.systemAccessGranted; },
    get isCameraSystemAccessRequested() { return permissions.camera.systemAccessRequested; },
    get isCameraAppAccessGranted() { return permissions.camera.appAccessGranted; },
    get isCameraAppAccessRequested() { return permissions.camera.appAccessRequested; },
    get isMicAvailable() { return permissions.mic.available; },
    get isMicSystemAccessGranted() { return permissions.mic.systemAccessGranted; },
    get isMicSystemAccessRequested() { return permissions.mic.systemAccessRequested; },
    get isMicAppAccessGranted() { return permissions.mic.appAccessGranted; },
    get isMicAppAccessRequested() { return permissions.mic.appAccessRequested; },
    async init() {
      permissionsPending ??= query<PermissionsInfo>('WebAppPermissionsGetInfo').then(info => {
        update(info);
        permissionsInited = true;
        return snapshot();
      }).finally(() => { permissionsPending = undefined; });
      return permissionsPending;
    },
    async requestAccess(requested, reason) {
      checkPermissions('permissions_request_access');
      const selected: MediaPermission[] = [...new Set(Array.isArray(requested) ? requested : [requested])];
      for (const name of selected) {
        if (platform !== 'web' && !permissions[name].available) fail('permissions_request_access.' + name + '_not_supported');
      }
      const needed = selected.filter(name => {
        const info = permissions[name];
        return !(info.appAccessGranted && info.systemAccessGranted)
          && !(info.appAccessRequested && !info.appAccessGranted)
          && !(info.systemAccessRequested && !info.systemAccessGranted);
      });
      if (!needed.length) return snapshot();
      try {
        update(await query<PermissionsInfo>('WebAppPermissionsRequestAccess', {
          reason: reason?.slice(0, 128),
          permissions: needed.map(name => ({ [name]: true })),
        }, 60000));
      } catch (error) {
        const code = (error as { error?: { code?: string } })?.error?.code?.split('.').pop() ?? '';
        for (const name of needed) {
          if (code === name + '_app_permission_denied' || code === 'app_permission_denied') permissions[name].appAccessRequested = true;
          if (code === name + '_system_permission_denied' || code === 'system_permission_denied') permissions[name].systemAccessRequested = true;
        }
        throw error;
      }
      return snapshot();
    },
    openMaxSettings: () => settings('max'),
    openSystemSettings: () => settings('system'),
  };
  return { BiometricManager, NfcManager, PermissionsManager };
}
