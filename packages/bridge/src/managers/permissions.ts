import { clientError, type MaxClientError } from '../errors.js';
import type { SendRequest } from '../request.js';
import type { MaxPlatform, MediaPermission, PermissionsInfo, PermissionsManager } from '../types.js';
import { createOperationQueue } from './operation-queue.js';

function emptyPermission() {
  return {
    available: false, systemAccessGranted: false, systemAccessRequested: false,
    appAccessGranted: false, appAccessRequested: false,
  };
}

export function createPermissionsManager(request: SendRequest, platform: MaxPlatform | undefined): PermissionsManager {
  let permissions: PermissionsInfo = { camera: emptyPermission(), mic: emptyPermission() };
  let inited = false;
  const refused = new Set<string>();
  const snapshot = () => ({ camera: { ...permissions.camera }, mic: { ...permissions.mic } });
  const update = (info: PermissionsInfo) => {
    permissions = {
      camera: { ...permissions.camera, ...info.camera },
      mic: { ...permissions.mic, ...info.mic },
    };
  };
  const { init, enqueue } = createOperationQueue(async () => {
    update(await request('WebAppPermissionsGetInfo'));
    inited = true;
    return snapshot();
  });
  const checkPermissions = (operation: string) => {
    if (!inited) throw clientError(operation + '.not_inited');
  };
  const settings = async (kind: 'max' | 'system') => {
    const operation = kind === 'max' ? 'permissions_open_max_settings' : 'permissions_open_settings';
    checkPermissions(operation);
    const entries = [permissions.camera, permissions.mic].filter(info => platform === 'web' || info.available);
    const granted = kind === 'max' ? 'appAccessGranted' : 'systemAccessGranted';
    if (entries.length && entries.every(info => info[granted])) throw clientError(operation + '.already_enabled');
    if (refused.has(kind)) throw clientError(operation + '.refused');
    try {
      const command = kind === 'max' ? 'WebAppPermissionsOpenMaxSettings' : 'WebAppPermissionsOpenSystemSettings';
      return await request(command);
    } catch (error) {
      if ((error as MaxClientError | undefined)?.error?.code?.endsWith('.refused')) refused.add(kind);
      throw error;
    }
  };

  return {
    get isInited() { return inited; },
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
    init,
    async requestAccess(requested, reason) {
      const selected: MediaPermission[] = [...new Set(Array.isArray(requested) ? requested : [requested])];
      return enqueue(async () => {
        checkPermissions('permissions_request_access');
        for (const name of selected) {
          if (platform !== 'web' && !permissions[name].available) {
            throw clientError('permissions_request_access.' + name + '_not_supported');
          }
        }
        const needed = selected.filter(name => {
          const info = permissions[name];
          return !(info.appAccessGranted && info.systemAccessGranted)
            && !(info.appAccessRequested && !info.appAccessGranted)
            && !(info.systemAccessRequested && !info.systemAccessGranted);
        });
        if (!needed.length) return snapshot();
        try {
          update(await request('WebAppPermissionsRequestAccess', {
            reason: reason?.slice(0, 128),
            permissions: needed.map(name => name === 'camera' ? { camera: true } : { mic: true }),
          }));
        } catch (error) {
          const code = (error as MaxClientError | undefined)?.error?.code?.split('.').pop();
          for (const name of needed) {
            const info = permissions[name];
            if (code === name + '_app_permission_denied' || code === 'app_permission_denied') {
              info.appAccessRequested = true;
            }
            if (code === name + '_system_permission_denied' || code === 'system_permission_denied') {
              info.systemAccessRequested = true;
            }
          }
          throw error;
        }
        return snapshot();
      });
    },
    openMaxSettings: () => enqueue(() => settings('max')),
    openSystemSettings: () => enqueue(() => settings('system')),
  };
}
