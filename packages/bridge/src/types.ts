/** Platform reported by MAX Bridge. */
export type MaxPlatform = 'android' | 'ios' | 'desktop' | 'web';
export type MaxChatType = 'DIALOG' | 'CHAT' | 'CHANNEL';

export interface UnsafeUser {
  readonly id: number;
  readonly first_name: string;
  readonly last_name?: string | null;
  readonly username?: string | null;
  readonly language_code?: string | null;
  readonly photo_url?: string | null;
}

/** Launch data for display. For authentication send the raw initData to a server. */
export interface UnsafeInitData {
  readonly auth_date?: number;
  readonly hash?: string;
  readonly query_id?: string;
  readonly ip?: string;
  readonly user?: UnsafeUser;
  readonly chat?: { readonly id: number; readonly type: MaxChatType };
  readonly start_param?: string;
}

export interface ViewportSize {
  height: string;
  width: string;
}

export interface ContactInfo {
  phone: string;
  authDate: string;
  hash: string;
}

export type ShareContentOptions = { text: string; link?: string } | { text?: string; link: string };
export type ShareMaxContentOptions = ShareContentOptions | { mid: string; chatType: 'DIALOG' | 'CHAT' };
export interface ShareResult {
  status: 'shared' | 'cancelled';
}

export interface MaxBackButton {
  readonly isVisible: boolean;
  show?(): void;
  hide?(): void;
  onClick?(callback: () => void): void;
  offClick?(callback: () => void): void;
}

export interface StorageChange {
  status: 'updated' | 'removed';
}

export interface StorageItem {
  key: string;
  value: string;
}

export interface DeviceStorage {
  setItem?(key: string, value: string): Promise<StorageChange>;
  getItem?(key: string): Promise<StorageItem>;
  removeItem?(key: string): Promise<StorageChange>;
  clear?(): Promise<unknown>;
}

export interface SecureStorage {
  setItem?(key: string, value: string): Promise<StorageChange>;
  getItem?(key: string): Promise<StorageItem>;
  removeItem?(key: string): Promise<StorageChange>;
  clear?(): Promise<unknown>;
}

export type BiometryType = 'finger' | 'face' | 'unknown';

export interface BiometryInfo {
  available: boolean;
  type: BiometryType[];
  accessRequested: boolean;
  accessGranted: boolean;
  tokenSaved: boolean;
  deviceId: string | null;
}

export interface BiometricManager {
  readonly isInited: boolean;
  readonly isBiometricAvailable: boolean;
  readonly isAccessRequested: boolean;
  readonly isAccessGranted: boolean;
  readonly isBiometricTokenSaved: boolean;
  readonly biometricType: BiometryType[];
  readonly deviceId: string | null;
  init?(): Promise<BiometryInfo>;
  requestAccess?(reason?: string): Promise<BiometryInfo>;
  authenticate?(reason?: string): Promise<{ status: 'authorized'; token: string }>;
  updateBiometricToken?(token?: string, reason?: string): Promise<StorageChange>;
  openSettings?(): Promise<{ status: 'opened' }>;
}

export type MediaPermission = 'camera' | 'mic';

export interface PermissionInfo {
  available: boolean;
  systemAccessGranted: boolean;
  systemAccessRequested: boolean;
  appAccessGranted: boolean;
  appAccessRequested: boolean;
}

export interface PermissionsInfo {
  camera: PermissionInfo;
  mic: PermissionInfo;
}

export interface PermissionsManager {
  readonly isInited: boolean;
  readonly isCameraAvailable: boolean;
  readonly isCameraSystemAccessGranted: boolean;
  readonly isCameraSystemAccessRequested: boolean;
  readonly isCameraAppAccessGranted: boolean;
  readonly isCameraAppAccessRequested: boolean;
  readonly isMicAvailable: boolean;
  readonly isMicSystemAccessGranted: boolean;
  readonly isMicSystemAccessRequested: boolean;
  readonly isMicAppAccessGranted: boolean;
  readonly isMicAppAccessRequested: boolean;
  init?(): Promise<PermissionsInfo>;
  requestAccess?(permissions: MediaPermission | readonly [MediaPermission, ...MediaPermission[]], reason?: string): Promise<PermissionsInfo>;
  openMaxSettings?(): Promise<unknown>;
  openSystemSettings?(): Promise<unknown>;
}

export type ImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
export type NotificationType = 'error' | 'success' | 'warning';

export interface HapticFeedback {
  impactOccurred?(style: ImpactStyle, disableVibrationFallback?: boolean): Promise<{ status: 'impactOccured' }>;
  notificationOccurred?(type: NotificationType, disableVibrationFallback?: boolean): Promise<{ status: 'notificationOccured' }>;
  selectionChanged?(disableVibrationFallback?: boolean): Promise<{ status: 'selectionChanged' }>;
}

export interface NfcInfo {
  available: boolean;
  enabled: boolean;
  accessRevoked?: boolean;
}

export interface NfcManager {
  readonly isInited: boolean;
  init?(): Promise<NfcInfo>;
  openSystemSettings?(): Promise<{ status: 'opened' }>;
  emulateNfcTag?(nfctag?: string): Promise<{ status: 'scanned' | 'stopped' }>;
}

export interface ScreenCapture {
  enableScreenCapture?(): Promise<{ isScreenCaptureEnabled: boolean }>;
  disableScreenCapture?(): Promise<{ isScreenCaptureEnabled: boolean }>;
}

/** The documented public API. An older client can lack individual methods or managers. */
export interface MaxWebApp {
  readonly initData: string | null;
  readonly initDataUnsafe?: UnsafeInitData | null;
  readonly platform?: MaxPlatform | null;
  readonly version?: string | null;
  readonly deviceName?: string | null;
  readonly BackButton?: MaxBackButton;
  readonly BiometricManager?: BiometricManager;
  readonly DeviceStorage?: DeviceStorage;
  readonly HapticFeedback?: HapticFeedback;
  readonly NfcManager?: NfcManager;
  readonly PermissionsManager?: PermissionsManager;
  readonly ScreenCapture?: ScreenCapture;
  readonly SecureStorage?: SecureStorage;
  getLaunchContext?(): Promise<{ entryPoint: 'tabbar' | 'default' }>;
  requestScreenMaxBrightness?(): Promise<{ maxBrightness: boolean }>;
  restoreScreenBrightness?(): Promise<{ maxBrightness: boolean }>;
  getViewportSize?(): Promise<ViewportSize>;
  requestContact?(): Promise<ContactInfo>;
  enableClosingConfirmation?(): void;
  disableClosingConfirmation?(): void;
  openLink?(url: string): void;
  openMaxLink?(url: string): void;
  downloadFile?(url: string, fileName: string): Promise<{ status: 'downloading' | 'cancelled' }>;
  shareContent?(params: ShareContentOptions): Promise<ShareResult>;
  shareMaxContent?(params: ShareMaxContentOptions): Promise<ShareResult>;
  openCodeReader?(fileSelect?: boolean): Promise<{ value: string }>;
}

export interface LaunchParams {
  readonly initData: string;
  readonly initDataUnsafe: UnsafeInitData | undefined;
  readonly platform: MaxPlatform | undefined;
  readonly version: string | undefined;
  readonly deviceName: string | undefined;
}

export interface BridgeOptions {
  /** HTTPS origin of the parent MAX client when running in an iframe. */
  targetOrigin?: string;
}

declare global {
  interface Window {
    readonly WebApp?: MaxWebApp;
  }
}
