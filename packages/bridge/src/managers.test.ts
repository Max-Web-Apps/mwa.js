import { afterEach, describe, expect, it, vi } from 'vitest';
import { native } from '../test/native.js';
import { MaxBridgeError, request, supports } from './index.js';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const available = {
  available: true, systemAccessGranted: false, systemAccessRequested: false,
  appAccessGranted: false, appAccessRequested: false,
};
const granted = {
  ...available, systemAccessGranted: true, systemAccessRequested: true,
  appAccessGranted: true, appAccessRequested: true,
};
const ungranted = { camera: available, mic: available };

describe('PermissionsManager', () => {
  it('deduplicates init and waits for its snapshot before requesting access', async () => {
    const { app, commands, reply } = native('android');
    const manager = app.PermissionsManager!;
    const first = manager.init!();
    const second = manager.init!();
    const access = manager.requestAccess!('camera', 'scan');
    const refresh = manager.init!();
    const duplicate = manager.init!();
    expect(commands.map(({ name }) => name)).toEqual(['WebAppPermissionsGetInfo']);
    reply(0, ungranted);
    const [snapshot] = await Promise.all([first, second]);
    expect(commands[1]).toMatchObject({
      name: 'WebAppPermissionsRequestAccess', data: { permissions: [{ camera: true }], reason: 'scan' },
    });
    reply(1, { camera: granted, mic: available });
    expect(await access).toEqual({ camera: granted, mic: available });
    expect(commands[2]?.name).toBe('WebAppPermissionsGetInfo');
    reply(2, { camera: granted, mic: available });
    for (const result of await Promise.all([refresh, duplicate])) {
      expect(result.camera.appAccessGranted).toBe(true);
    }
    expect(commands).toHaveLength(3);
    expect(snapshot).toEqual(ungranted);
    expect(manager.isCameraAppAccessGranted).toBe(true);
  });

  it('refreshes after in-flight access and ignores a late duplicate reply', async () => {
    const { app, commands, reply } = native('android');
    const manager = app.PermissionsManager!;
    const initial = manager.init!();
    reply(0, ungranted);
    await initial;

    const access = manager.requestAccess!('camera');
    const refresh = manager.init!();
    expect(commands.map(({ name }) => name)).toEqual(['WebAppPermissionsGetInfo', 'WebAppPermissionsRequestAccess']);
    reply(1, { camera: granted, mic: available });
    const snapshot = await access;
    expect(commands[2]?.name).toBe('WebAppPermissionsGetInfo');
    reply(1, ungranted);
    expect(manager.isCameraAppAccessGranted).toBe(true);
    reply(2, { camera: granted, mic: granted });
    expect(await refresh).toEqual({ camera: granted, mic: granted });
    snapshot.camera.appAccessGranted = false;
    expect(manager.isCameraAppAccessGranted).toBe(true);
    expect(manager.isMicAppAccessGranted).toBe(true);
  });

  it.each([
    ['camera_app_permission_denied', 'appAccessRequested', false],
    ['system_permission_denied', 'systemAccessRequested', true],
  ] as const)('records %s before the next access check', async (code, flag, micDenied) => {
    const { app, commands, reply } = native('android');
    const manager = app.PermissionsManager!;
    const initial = manager.init!();
    reply(0, ungranted);
    await initial;

    const error = { error: { code: 'client.permissions_request_access.' + code, message: 'detail' } };
    const denied = expect(manager.requestAccess!(['camera', 'mic'])).rejects.toEqual(error);
    const next = manager.requestAccess!('camera');
    expect(commands).toHaveLength(2);
    reply(1, error);
    await denied;
    const snapshot = await next;
    expect(snapshot.camera[flag]).toBe(true);
    expect(snapshot.mic[flag]).toBe(micDenied);
    expect(commands).toHaveLength(2);
  });

  it('preserves pre-init errors and retries after a failed init', async () => {
    const { app, commands, reply } = native('android');
    const manager = app.PermissionsManager!;
    await expect(manager.requestAccess!('camera')).rejects.toEqual({
      error: { code: 'client.permissions_request_access.not_inited' },
    });
    expect(commands).toHaveLength(0);
    const init = expect(manager.init!()).rejects.toMatchObject({ code: 'invalid_response' });
    const waiting = expect(manager.requestAccess!('camera')).rejects.toMatchObject({
      error: { code: 'client.permissions_request_access.not_inited' },
    });
    reply(0, {});
    await Promise.all([init, waiting]);
    const retry = manager.init!();
    reply(1, ungranted);
    expect(await retry).toEqual(ungranted);
  });

  it.each([
    ['android', true], ['web', true], ['ios', false], ['desktop', false], [null, false],
  ] as const)('reports support on platform %s: %s', (platform, expected) => {
    const { app } = native(platform);
    expect(supports('PermissionsManager.init', app)).toBe(expected);
    expect(supports('PermissionsManager.requestAccess', app)).toBe(expected);
  });
});

const biometricInfo = {
  available: true, type: ['finger'], accessRequested: false, accessGranted: false, tokenSaved: false, deviceId: null,
};
const biometricGranted = { ...biometricInfo, accessRequested: true, accessGranted: true };

describe('BiometricManager', () => {
  it('applies access before a dependent token write and returns independent snapshots', async () => {
    const { app, commands, reply } = native('android');
    const manager = app.BiometricManager!;
    const first = manager.init!();
    const second = manager.init!();
    const access = manager.requestAccess!('scan');
    const save = manager.updateBiometricToken!('token');
    const afterSave = manager.init!();
    expect(commands.map(({ name }) => name)).toEqual(['WebAppBiometryGetInfo']);
    reply(0, biometricInfo);
    const [initial] = await Promise.all([first, second]);
    expect(commands[1]?.name).toBe('WebAppBiometryRequestAccess');
    reply(1, biometricGranted);
    const permission = await access;
    expect(commands[2]).toMatchObject({ name: 'WebAppBiometryUpdateToken', data: { token: 'token' } });
    reply(2, { status: 'updated' });
    await expect(save).resolves.toEqual({ status: 'updated' });
    expect((await afterSave).tokenSaved).toBe(true);
    expect(initial.accessGranted).toBe(false);
    expect(permission.tokenSaved).toBe(false);
    permission.type.push('face');
    expect(manager.biometricType).toEqual(['finger']);
    expect(manager.isBiometricTokenSaved).toBe(true);
  });

  it.each([
    ['token', undefined, 'updated', 'removed'], [undefined, 'token', 'removed', 'updated'],
  ] as const)('orders token changes from %s to %s', async (firstToken, secondToken, firstStatus, secondStatus) => {
    const { app, commands, reply } = native('android');
    const manager = app.BiometricManager!;
    const initial = manager.init!();
    reply(0, biometricGranted);
    await initial;

    const first = manager.updateBiometricToken!(firstToken);
    const second = manager.updateBiometricToken!(secondToken);
    const snapshot = manager.init!();
    expect(commands).toHaveLength(2);
    reply(1, { status: firstStatus });
    await expect(first).resolves.toEqual({ status: firstStatus });
    expect(commands[2]?.name).toBe('WebAppBiometryUpdateToken');
    reply(1, { status: firstStatus });
    reply(2, { status: secondStatus });
    await expect(second).resolves.toEqual({ status: secondStatus });
    expect((await snapshot).tokenSaved).toBe(secondStatus === 'updated');
    expect(manager.isBiometricTokenSaved).toBe(secondStatus === 'updated');
  });

  it('preserves MAX token errors and continues queued writes after rejection', async () => {
    const { app, commands, reply } = native('android');
    const manager = app.BiometricManager!;
    const initial = manager.init!();
    reply(0, biometricGranted);
    await initial;

    const error = { error: { code: 'client.biometry_update_token.permission_denied', message: 'detail' } };
    const failure = expect(manager.updateBiometricToken!()).rejects.toEqual(error);
    const save = manager.updateBiometricToken!('token');
    reply(1, error);
    await failure;
    expect(commands[2]).toMatchObject({ name: 'WebAppBiometryUpdateToken', data: { token: 'token' } });
    reply(2, { status: 'updated' });
    await expect(save).resolves.toEqual({ status: 'updated' });
    expect(manager.isBiometricTokenSaved).toBe(true);
  });

  it('ignores a timed-out token write reply even after a later removal succeeds', async () => {
    vi.useFakeTimers();
    const { app, reply } = native('android');
    const manager = app.BiometricManager!;
    const initial = manager.init!();
    reply(0, biometricGranted);
    await initial;

    const save = expect(manager.updateBiometricToken!('token')).rejects.toEqual({
      error: { code: 'client.biometry_update_token.request_timeout' },
    });
    const remove = manager.updateBiometricToken!();
    await vi.advanceTimersByTimeAsync(60000);
    await save;
    const viewport = app.getViewportSize!();
    reply(2, { status: 'removed' });
    await expect(remove).resolves.toEqual({ status: 'removed' });
    reply(1, { status: 'updated' });
    reply(3, { width: '100', height: '200' });
    await viewport;
    expect(manager.isBiometricTokenSaved).toBe(false);
  });
});

it('replaces the full NFC snapshot when accessRevoked is absent', async () => {
  const { app, commands, reply } = native('android');
  const manager = app.NfcManager!;
  const first = manager.init!();
  const second = manager.init!();
  expect(commands).toHaveLength(1);
  const enabled = { available: true, enabled: true };
  reply(0, { ...enabled, accessRevoked: true });
  await Promise.all([first, second]);
  await expect(manager.emulateNfcTag!('data')).rejects.toEqual({
    error: { code: 'client.nfc_emulate_nfc_tag.access_revoked' },
  });
  const fresh = manager.init!();
  reply(1, enabled);
  expect(await fresh).toEqual(enabled);
  const emulation = manager.emulateNfcTag!('data');
  expect(commands[2]?.name).toBe('WebAppNfcEmulateNfcTag');
  reply(2, { status: 'scanned' });
  await expect(emulation).resolves.toEqual({ status: 'scanned' });
});

describe.each(['DeviceStorage', 'SecureStorage'] as const)('%s response validation', kind => {
  it('matches the sent key for both facade and low-level requests', async () => {
    const { app, reply } = native('android');
    const payload = { key: 'raw' };
    const lowLevel = request(`WebApp${kind}GetKey`, payload);
    payload.key = 'later';
    const facade = expect(app[kind]!.getItem!('user+key')).rejects.toMatchObject({
      name: 'MaxBridgeError', code: 'invalid_response',
    });
    reply(1, { key: 'different', value: 'other data' });
    reply(0, { key: 'raw', value: '' });
    await facade;
    await expect(lowLevel).resolves.toEqual({ key: 'raw', value: '' });

    const mismatch = expect(request(`WebApp${kind}GetKey`, { key: 'raw' })).rejects.toBeInstanceOf(MaxBridgeError);
    reply(2, { key: 'later', value: '' });
    await mismatch;
  });

  it('matches save and removal status, preserving native errors', async () => {
    const { app, reply, commands } = native('android');
    const storage = app[kind]!;
    const save = request(`WebApp${kind}SaveKey`, { key: 'key', value: '' });
    const remove = storage.removeItem!('key');
    const unexpectedSave = expect(storage.setItem!('key', 'text')).rejects.toMatchObject({ code: 'invalid_response' });
    const unexpectedRemove = expect(request(`WebApp${kind}SaveKey`, { key: 'key', value: null }))
      .rejects.toMatchObject({ code: 'invalid_response' });
    const error = { error: { code: 'client.storage.not_found' } };
    const nativeError = expect(storage.getItem!('key')).rejects.toEqual(error);
    expect(commands[1]).toMatchObject({ data: { key: 'key', value: null } });
    reply(4, error);
    reply(3, { status: 'updated' });
    reply(2, { status: 'removed' });
    reply(1, { status: 'removed' });
    reply(0, { status: 'updated' });
    await expect(save).resolves.toEqual({ status: 'updated' });
    await expect(remove).resolves.toEqual({ status: 'removed' });
    await Promise.all([unexpectedSave, unexpectedRemove, nativeError]);
  });
});
