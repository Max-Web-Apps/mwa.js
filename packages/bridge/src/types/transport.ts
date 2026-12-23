export type Payload = Record<string, unknown>;

export type NativeReceiver = (name: string, json?: string) => unknown;

export type HostWindow = Window & {
  WebApp?: { sendEvent?: NativeReceiver };
  WebViewHandler?: { postEvent(name: string, json: string): void };
};

export type BridgeEnvironment = { host: HostWindow } & (
  { kind: 'webview' } | { kind: 'iframe'; targetOrigin: string }
);

export function isPayload(value: unknown): value is Payload {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
