import type { RequestCommand } from './commands.js';
import { isPayload, type Payload } from './types/transport.js';

interface RequestSpec {
  validate(value: Payload, payload: Payload): boolean;
  queryId?: true;
  timeout?: number;
}

function strings(...keys: string[]) {
  return (value: Payload) => keys.every(key => typeof value[key] === 'string');
}

function status(...values: string[]) {
  return (value: Payload) => typeof value.status === 'string' && values.includes(value.status);
}

function biometry(value: Payload): boolean {
  return typeof value.available === 'boolean' && Array.isArray(value.type)
    && value.type.every(type => type === 'finger' || type === 'face' || type === 'unknown')
    && ['accessGranted', 'accessRequested', 'tokenSaved'].every(key => typeof value[key] === 'boolean')
    && (value.deviceId === undefined || value.deviceId === null || typeof value.deviceId === 'string');
}

function permissions(value: Payload): boolean {
  return ['camera', 'mic'].every(key => {
    const info = value[key];
    return isPayload(info) && [
      'available', 'systemAccessGranted', 'systemAccessRequested', 'appAccessGranted', 'appAccessRequested',
    ].every(field => typeof info[field] === 'boolean');
  });
}

const anyPayload = () => true;
const storageChange = status('updated', 'removed');
const storageSave = (value: Payload, payload: Payload) =>
  (typeof payload.value === 'string' && value.status === 'updated')
  || (payload.value === null && value.status === 'removed');
const storageItem = (value: Payload, payload: Payload) =>
  typeof value.key === 'string' && value.key === payload.key && typeof value.value === 'string';
const opened = status('opened');

export const requestSpecs: Record<RequestCommand, RequestSpec> = {
  WebAppGetViewportSize: { validate: strings('width', 'height') },
  WebAppRequestPhone: { validate: strings('phone', 'authDate', 'hash'), timeout: 60000 },
  WebAppGetLaunchContext: { validate: value => value.entryPoint === 'tabbar' || value.entryPoint === 'default' },
  WebAppDownloadFile: { validate: status('downloading', 'cancelled'), timeout: 60000 },
  WebAppShare: { validate: status('shared', 'cancelled'), timeout: 60000 },
  WebAppMaxShare: { validate: status('shared', 'cancelled'), timeout: 60000 },
  WebAppOpenCodeReader: { validate: strings('value'), timeout: 600000 },
  WebAppChangeScreenBrightness: { validate: value => typeof value.maxBrightness === 'boolean' },
  WebAppSetupScreenCaptureBehavior: { validate: value => typeof value.isScreenCaptureEnabled === 'boolean' },
  WebAppDeviceStorageSaveKey: { validate: storageSave, queryId: true },
  WebAppDeviceStorageGetKey: { validate: storageItem, queryId: true },
  WebAppDeviceStorageClear: { validate: anyPayload, queryId: true },
  WebAppSecureStorageSaveKey: { validate: storageSave, queryId: true },
  WebAppSecureStorageGetKey: { validate: storageItem, queryId: true },
  WebAppSecureStorageClear: { validate: anyPayload, queryId: true },
  WebAppHapticFeedbackImpact: { validate: status('impactOccured'), queryId: true },
  WebAppHapticFeedbackNotification: { validate: status('notificationOccured'), queryId: true },
  WebAppHapticFeedbackSelectionChange: { validate: status('selectionChanged'), queryId: true },
  WebAppBiometryGetInfo: { validate: biometry, queryId: true },
  WebAppBiometryRequestAccess: { validate: biometry, queryId: true, timeout: 60000 },
  WebAppBiometryRequestAuth: {
    validate: value => value.status === 'authorized' && typeof value.token === 'string', queryId: true, timeout: 60000,
  },
  WebAppBiometryUpdateToken: { validate: storageChange, queryId: true, timeout: 60000 },
  WebAppBiometryOpenSettings: { validate: opened, queryId: true, timeout: 60000 },
  WebAppNfcGetInfo: {
    validate: value => typeof value.available === 'boolean' && typeof value.enabled === 'boolean'
      && (value.accessRevoked === undefined || typeof value.accessRevoked === 'boolean'),
    queryId: true,
  },
  WebAppNfcOpenSystemSettings: { validate: opened, queryId: true },
  WebAppNfcEmulateNfcTag: { validate: status('scanned', 'stopped'), queryId: true, timeout: 30000 },
  WebAppPermissionsGetInfo: { validate: permissions, queryId: true },
  WebAppPermissionsRequestAccess: { validate: permissions, queryId: true, timeout: 60000 },
  WebAppPermissionsOpenMaxSettings: { validate: anyPayload, queryId: true, timeout: 60000 },
  WebAppPermissionsOpenSystemSettings: { validate: anyPayload, queryId: true, timeout: 60000 },
};
