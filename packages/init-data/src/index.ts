export interface User {
  id: string;
  first_name: string;
  last_name?: string | null;
  username?: string | null;
  language_code?: string | null;
  photo_url?: string | null;
}

export interface Chat {
  id: string;
  type: 'DIALOG' | 'CHAT' | 'CHANNEL';
}

export interface InitData {
  auth_date: number;
  hash: string;
  query_id?: string;
  ip?: string;
  start_param?: string;
  user?: User;
  chat?: Chat;
}

export interface ValidateOptions {
  /** Maximum age in seconds. Set to 0 to disable the age check. Defaults to 3600. */
  expiresIn?: number;
}

export type InitDataErrorCode =
  | 'invalid_url'
  | 'missing_web_app_data'
  | 'malformed_parameters'
  | 'duplicate_parameter'
  | 'missing_hash'
  | 'invalid_hash'
  | 'invalid_signature'
  | 'invalid_auth_date'
  | 'expired'
  | 'invalid_payload';

export class InitDataError extends Error {
  readonly name = 'InitDataError';

  constructor(readonly code: InitDataErrorCode, message: string) {
    super(message);
  }
}

export type ValidationResult =
  | { ok: true; data: InitData }
  | { ok: false; error: InitDataError };

function readParameters(raw: string, formEncoded = false): Map<string, string> {
  const parameters = new Map<string, string>();
  if (!raw) return parameters;

  function decode(input: string): string {
    try {
      return decodeURIComponent(formEncoded ? input.replaceAll('+', ' ') : input);
    } catch {
      throw new InitDataError('malformed_parameters', 'Invalid percent encoding in launch parameters.');
    }
  }

  for (const pair of raw.split('&')) {
    const separator = pair.indexOf('=');
    if (separator <= 0) {
      throw new InitDataError('malformed_parameters', 'Expected key=value launch parameters.');
    }

    const key = decode(pair.slice(0, separator));
    const value = decode(pair.slice(separator + 1));
    if (/[=\r\n]/.test(key) || (!formEncoded && /[\r\n]/.test(value))) {
      throw new InitDataError('malformed_parameters', 'Invalid separator in launch parameters.');
    }
    if (parameters.has(key)) {
      throw new InitDataError('duplicate_parameter', 'A launch parameter occurs more than once.');
    }
    parameters.set(key, value);
  }
  return parameters;
}

/** Extracts the raw WebAppData field from an absolute MAX mini-app launch URL. */
export function extractInitData(url: string | URL): string {
  let fragment: string;
  try {
    fragment = new URL(url).hash.slice(1);
  } catch {
    throw new InitDataError('invalid_url', 'Expected an absolute launch URL.');
  }

  const raw = readParameters(fragment, true).get('WebAppData');
  if (!raw) throw new InitDataError('missing_web_app_data', 'The URL fragment has no WebAppData.');
  return raw;
}

function readHash(parameters: ReadonlyMap<string, string>): string {
  const hash = parameters.get('hash');
  if (hash === undefined) throw new InitDataError('missing_hash', 'The launch data has no hash.');
  if (!/^[a-f0-9]{64}$/i.test(hash)) {
    throw new InitDataError('invalid_hash', 'Expected a hexadecimal SHA-256 signature.');
  }
  return hash;
}

function readAuthDate(parameters: ReadonlyMap<string, string>): number {
  const raw = parameters.get('auth_date');
  const value = Number(raw);
  if (!raw || !/^\d+$/.test(raw) || !Number.isSafeInteger(value)) {
    throw new InitDataError('invalid_auth_date', 'Expected auth_date as a Unix timestamp in seconds.');
  }
  return value;
}

function readObject(raw: string, field: 'user' | 'chat'): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(raw, (key: string, item: unknown, context?: { source?: string }) => {
      const source = context?.source;
      return key === 'id' && typeof item === 'number' && source && /^-?\d+$/.test(source)
        ? BigInt(source)
        : item;
    });
  } catch {
    throw new InitDataError('invalid_payload', 'Invalid JSON in ' + field + '.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new InitDataError('invalid_payload', 'Expected an object in ' + field + '.');
  }
  return value as Record<string, unknown>;
}

function readId(data: Record<string, unknown>): string {
  const id = data.id;
  if (typeof id !== 'bigint' || id < -(2n ** 63n) || id >= 2n ** 63n) {
    throw new InitDataError('invalid_payload', 'Expected a signed 64-bit integer identifier.');
  }
  return id.toString();
}

const profileFields = ['last_name', 'username', 'language_code', 'photo_url'] as const;

function readUser(raw: string): User {
  const value = readObject(raw, 'user');
  if (typeof value.first_name !== 'string') {
    throw new InitDataError('invalid_payload', 'Expected user.first_name to be a string.');
  }
  const user: User = { id: readId(value), first_name: value.first_name };
  for (const field of profileFields) {
    const item = value[field];
    if (item === undefined) continue;
    if (item !== null && typeof item !== 'string') {
      throw new InitDataError('invalid_payload', 'Expected a nullable string in user.' + field + '.');
    }
    user[field] = item;
  }
  return user;
}

function readChat(raw: string): Chat {
  const { type, ...value } = readObject(raw, 'chat');
  if (type !== 'DIALOG' && type !== 'CHAT' && type !== 'CHANNEL') {
    throw new InitDataError('invalid_payload', 'Unknown MAX chat type.');
  }
  return { id: readId(value), type };
}

function parseFields(parameters: ReadonlyMap<string, string>, hash: string, authDate: number): InitData {
  const data: InitData = { hash, auth_date: authDate };
  for (const key of ['query_id', 'ip', 'start_param'] as const) {
    const value = parameters.get(key);
    if (value !== undefined) data[key] = value;
  }
  const user = parameters.get('user');
  const chat = parameters.get('chat');
  if (user !== undefined) data.user = readUser(user);
  if (chat !== undefined) data.chat = readChat(chat);
  return data;
}

/** Parses the raw data for inspection without verifying its authenticity. */
export function parse(raw: string): InitData {
  const parameters = readParameters(raw);
  return parseFields(parameters, readHash(parameters), readAuthDate(parameters));
}

const encoder = new TextEncoder();
const hmac = { name: 'HMAC', hash: 'SHA-256' };

async function verify(parameters: ReadonlyMap<string, string>, hash: string, botToken: string): Promise<boolean> {
  const launchParams = [...parameters.keys()].filter(key => key !== 'hash').sort()
    .map(key => key + '=' + parameters.get(key)).join('\n');
  const signature = Uint8Array.from(hash.match(/../g)!, byte => Number.parseInt(byte, 16));
  const salt = await crypto.subtle.importKey('raw', encoder.encode('WebAppData'), hmac, false, ['sign']);
  const secret = await crypto.subtle.sign('HMAC', salt, encoder.encode(botToken));
  const key = await crypto.subtle.importKey('raw', secret, hmac, false, ['verify']);
  return crypto.subtle.verify('HMAC', key, signature, encoder.encode(launchParams));
}

/** Verifies the original signed query before interpreting its JSON payload. Run this on the server. */
export async function validate(raw: string, botToken: string, options: ValidateOptions = {}): Promise<InitData> {
  if (!botToken.trim()) throw new TypeError('The MAX bot token must be non-empty.');
  const { expiresIn = 3600 } = options;
  if (!Number.isSafeInteger(expiresIn) || expiresIn < 0) {
    throw new RangeError('expiresIn must be a non-negative integer in seconds.');
  }

  const parameters = readParameters(raw);
  const hash = readHash(parameters);
  if (!await verify(parameters, hash, botToken)) {
    throw new InitDataError('invalid_signature', 'The MAX launch data signature did not match.');
  }

  const authDate = readAuthDate(parameters);
  if (expiresIn > 0 && Date.now() / 1000 - authDate > expiresIn) {
    throw new InitDataError('expired', 'The MAX launch data has expired.');
  }
  return parseFields(parameters, hash, authDate);
}

/** Returns invalid input as a result. Configuration and runtime failures still reject. */
export async function safeValidate(raw: string, botToken: string, options?: ValidateOptions): Promise<ValidationResult> {
  try {
    return { ok: true, data: await validate(raw, botToken, options) };
  } catch (error) {
    if (!(error instanceof InitDataError)) throw error;
    return { ok: false, error };
  }
}
