import type {
  BiometryInfo, BridgeOptions, ContactInfo, ImpactStyle, NfcInfo, NotificationType, PermissionsInfo,
  ShareContentOptions, ShareResult, StorageChange, StorageItem, ViewportSize,
} from './types.js';

export type PostEventPayloads = {
  WebAppSetupBackButton: { isVisible: boolean };
  WebAppSetupClosingBehavior: { needConfirmation: boolean };
  WebAppOpenLink: { url: string };
  WebAppOpenMaxLink: { url: string };
};

export type PostEventCommand = keyof PostEventPayloads;
export type PostEventPayload<Command extends PostEventCommand> = PostEventPayloads[Command];
export type PostEventArguments = {
  [Command in PostEventCommand]: [command: Command, payload: PostEventPayload<Command>, options?: BridgeOptions];
}[PostEventCommand];

type BiometryResponse = Omit<BiometryInfo, 'deviceId'> & { deviceId?: string | null };
type SettingsResult = { status: 'opened' };
type RawResult = Record<string, unknown>;
type PermissionSelection = { camera: true; mic?: never } | { mic: true; camera?: never };
type SaveKey = { key: string; value: string | null };
type GetKey = { key: string };
type Reason = { reason?: string | undefined };

/** Each entry pairs the command's wire payload with its successful reply, excluding requestId and queryId. */
export type RequestCommands = {
  WebAppGetViewportSize: [undefined, ViewportSize];
  WebAppRequestPhone: [undefined, ContactInfo];
  WebAppGetLaunchContext: [undefined, { entryPoint: 'tabbar' | 'default' }];
  WebAppDownloadFile: [{ url: string; file_name: string }, { status: 'downloading' | 'cancelled' }];
  WebAppShare: [ShareContentOptions, ShareResult];
  WebAppMaxShare: [ShareContentOptions | { chatId: string; messageId: string }, ShareResult];
  WebAppOpenCodeReader: [{ fileSelect: boolean }, { value: string }];
  WebAppChangeScreenBrightness: [{ maxBrightness: boolean }, { maxBrightness: boolean }];
  WebAppSetupScreenCaptureBehavior: [{ isScreenCaptureEnabled: boolean }, { isScreenCaptureEnabled: boolean }];
  WebAppDeviceStorageSaveKey: [SaveKey, StorageChange];
  WebAppDeviceStorageGetKey: [GetKey, StorageItem];
  WebAppDeviceStorageClear: [undefined, RawResult];
  WebAppSecureStorageSaveKey: [SaveKey, StorageChange];
  WebAppSecureStorageGetKey: [GetKey, StorageItem];
  WebAppSecureStorageClear: [undefined, RawResult];
  WebAppHapticFeedbackImpact: [
    { impactStyle: ImpactStyle; disableVibrationFallback?: boolean }, { status: 'impactOccured' },
  ];
  WebAppHapticFeedbackNotification: [
    { notificationType: NotificationType; disableVibrationFallback?: boolean }, { status: 'notificationOccured' },
  ];
  WebAppHapticFeedbackSelectionChange: [{ disableVibrationFallback?: boolean } | undefined, { status: 'selectionChanged' }];
  WebAppBiometryGetInfo: [undefined, BiometryResponse];
  WebAppBiometryRequestAccess: [Reason | undefined, BiometryResponse];
  WebAppBiometryRequestAuth: [Reason | undefined, { status: 'authorized'; token: string }];
  WebAppBiometryUpdateToken: [({ token?: string | undefined } & Reason) | undefined, StorageChange];
  WebAppBiometryOpenSettings: [undefined, SettingsResult];
  WebAppNfcGetInfo: [undefined, NfcInfo];
  WebAppNfcOpenSystemSettings: [undefined, SettingsResult];
  WebAppNfcEmulateNfcTag: [{ nfctag?: string | undefined } | undefined, { status: 'scanned' | 'stopped' }];
  WebAppPermissionsGetInfo: [undefined, PermissionsInfo];
  WebAppPermissionsRequestAccess: [{ reason?: string | undefined; permissions: readonly PermissionSelection[] }, PermissionsInfo];
  WebAppPermissionsOpenMaxSettings: [undefined, RawResult];
  WebAppPermissionsOpenSystemSettings: [undefined, RawResult];
};

export type RequestCommand = keyof RequestCommands;
export type RequestPayload<Command extends RequestCommand> = RequestCommands[Command][0];
export type RequestResult<Command extends RequestCommand> = RequestCommands[Command][1];

export interface RequestOptions extends BridgeOptions {
  /** Override the command timeout in milliseconds. */
  timeout?: number;
  /** Stop waiting for the reply. The client may still perform the command. */
  signal?: AbortSignal;
}

type RequestPayloadArguments<Command extends RequestCommand> =
  undefined extends RequestPayload<Command>
    ? [payload?: RequestPayload<Command>, options?: RequestOptions]
    : [payload: RequestPayload<Command>, options?: RequestOptions];

export type RequestArguments = {
  [Command in RequestCommand]: [command: Command, ...args: RequestPayloadArguments<Command>];
}[RequestCommand];

/** Arguments delivered to listeners of unsolicited MAX events. */
export type BridgeEvents = {
  WebAppBackButtonPressed: [];
};

export type EventName = keyof BridgeEvents;
export type EventListener<Name extends EventName> = (...args: BridgeEvents[Name]) => void;
