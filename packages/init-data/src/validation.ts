import { InitDataError } from './errors.js';
import { parseFields, readAuthDate, readHash, readParameters } from './parsing.js';
import type { InitData } from './types.js';

export interface ValidateOptions {
  /** Maximum age in seconds. Set to 0 to disable the age check. Defaults to 3600. */
  expiresIn?: number;
}

export type ValidationResult =
  | { ok: true; data: InitData }
  | { ok: false; error: InitDataError };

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
  if (expiresIn > 0) {
    const age = Date.now() / 1000 - authDate;
    if (age < -60) throw new InitDataError('invalid_auth_date', 'The MAX launch date is more than 60 seconds in the future.');
    if (age > expiresIn) throw new InitDataError('expired', 'The MAX launch data has expired.');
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
