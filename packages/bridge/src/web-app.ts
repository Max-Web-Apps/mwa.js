import { getBridge } from './bridge.js';
import { clientError } from './errors.js';
import { createBackButton } from './managers/back-button.js';
import { createBiometricManager } from './managers/biometric.js';
import { createNfcManager } from './managers/nfc.js';
import { createPermissionsManager } from './managers/permissions.js';
import { createStorage } from './managers/storage.js';
import type { BridgeOptions, MaxWebApp } from './types.js';

/** Creates or returns the MAX facade for the current window, if a transport is available. */
export function createWebApp(options?: BridgeOptions): MaxWebApp | undefined {
  const bridge = getBridge(options);
  if (!bridge) return undefined;
  if (bridge.webApp) return bridge.webApp;

  const { params, request, postEvent, subscribe } = bridge;
  bridge.webApp = {
    initData: params.initData,
    ...(params.initDataUnsafe ? { initDataUnsafe: params.initDataUnsafe } : {}),
    ...(params.platform ? { platform: params.platform } : {}),
    ...(params.version ? { version: params.version } : {}),
    ...(params.deviceName ? { deviceName: params.deviceName } : {}),
    BackButton: createBackButton(
      isVisible => postEvent('WebAppSetupBackButton', { isVisible }),
      callback => subscribe('WebAppBackButtonPressed', callback),
    ),
    BiometricManager: createBiometricManager(request),
    NfcManager: createNfcManager(request),
    PermissionsManager: createPermissionsManager(request, params.platform),
    DeviceStorage: createStorage(request, 'DeviceStorage'),
    SecureStorage: createStorage(request, 'SecureStorage'),
    getViewportSize: () => request('WebAppGetViewportSize'),
    requestContact: () => request('WebAppRequestPhone'),
    getLaunchContext: () => request('WebAppGetLaunchContext'),
    enableClosingConfirmation: () => postEvent('WebAppSetupClosingBehavior', { needConfirmation: true }),
    disableClosingConfirmation: () => postEvent('WebAppSetupClosingBehavior', { needConfirmation: false }),
    openLink: url => postEvent('WebAppOpenLink', { url }),
    openMaxLink: url => postEvent('WebAppOpenMaxLink', { url }),
    downloadFile: (url, fileName) => request('WebAppDownloadFile', { url, file_name: fileName }),
    shareContent: data => request('WebAppShare', { ...data }),
    shareMaxContent: data => {
      if (!('mid' in data)) return request('WebAppMaxShare', { ...data });
      try {
        const mid = String(data.mid).replace(/^mid\./, '');
        const chat = BigInt('0x' + mid.slice(0, 16));
        return request('WebAppMaxShare', {
          chatId: (data.chatType === 'CHAT' ? chat - 2n ** 64n : chat).toString(),
          messageId: BigInt('0x' + mid.slice(16)).toString(),
        });
      } catch {
        return Promise.reject(clientError('web_app_max_share.invalid_request'));
      }
    },
    openCodeReader: (fileSelect = true) => request('WebAppOpenCodeReader', { fileSelect }),
    requestScreenMaxBrightness: () => request('WebAppChangeScreenBrightness', { maxBrightness: true }),
    restoreScreenBrightness: () => request('WebAppChangeScreenBrightness', { maxBrightness: false }),
    ScreenCapture: {
      enableScreenCapture: () => request('WebAppSetupScreenCaptureBehavior', { isScreenCaptureEnabled: true }),
      disableScreenCapture: () => request('WebAppSetupScreenCaptureBehavior', { isScreenCaptureEnabled: false }),
    },
    HapticFeedback: {
      impactOccurred: (impactStyle, disableVibrationFallback = false) =>
        request('WebAppHapticFeedbackImpact', { impactStyle, disableVibrationFallback }),
      notificationOccurred: (notificationType, disableVibrationFallback = false) =>
        request('WebAppHapticFeedbackNotification', { notificationType, disableVibrationFallback }),
      selectionChanged: (disableVibrationFallback = false) =>
        request('WebAppHapticFeedbackSelectionChange', { disableVibrationFallback }),
    },
  };
  return bridge.webApp;
}
