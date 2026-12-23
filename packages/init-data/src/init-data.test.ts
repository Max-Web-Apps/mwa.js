import { afterEach, describe, expect, it, vi } from 'vitest';

import { AUTH_DATE, FORM_RAW, RAW, TOKEN } from '../../../test/fixture.js';
import { extractInitData, parse, safeValidate, validate } from './index.js';

afterEach(() => vi.useRealTimers());

describe('validate', () => {
  it('matches the independent HMAC vector and preserves raw ID precision and nullable fields', async () => {
    vi.useFakeTimers({ now: AUTH_DATE * 1000 });
    await expect(validate(RAW, TOKEN)).resolves.toMatchObject({
      auth_date: AUTH_DATE,
      user: { id: '9007199254740993', first_name: 'Лео + & = %', username: null, photo_url: null },
      chat: { id: '-9223372036854775808', type: 'DIALOG' },
      start_param: 'a+b%20&= Привет',
    });
  });

  it('decodes form spaces and escaped plus signs once before checking the independent vector', async () => {
    const options = { expiresIn: 0 };
    const form = RAW.replaceAll('%20', '+');
    await expect(validate(form, TOKEN, options)).resolves.toMatchObject({
      user: { first_name: 'Лео + & = %' },
      start_param: 'a+b%20&= Привет',
    });
    await expect(validate(RAW.replace('a%2Bb', 'a+b'), TOKEN, options)).rejects.toMatchObject({ code: 'invalid_signature' });
    await expect(validate(RAW.replace('extra=included&', ''), TOKEN, options)).rejects.toMatchObject({ code: 'invalid_signature' });
    await expect(validate(RAW.replace('max-fixture', 'modified'), TOKEN, options)).rejects.toMatchObject({ code: 'invalid_signature' });
    await expect(validate(RAW, 'wrong-token', options)).rejects.toMatchObject({ code: 'invalid_signature' });
  });

  it('allows one minute of clock skew unless the age check is disabled', async () => {
    vi.useFakeTimers({ now: (AUTH_DATE - 60) * 1000 });
    await expect(safeValidate(RAW, TOKEN)).resolves.toMatchObject({ ok: true });
    vi.setSystemTime((AUTH_DATE - 61) * 1000);
    await expect(safeValidate(RAW, TOKEN)).resolves.toMatchObject({ ok: false, error: { code: 'invalid_auth_date' } });
    await expect(safeValidate(RAW, TOKEN, { expiresIn: 0 })).resolves.toMatchObject({ ok: true });
  });

  it('validates the original form with emoji, int64 limits and a literal plus in query_id', async () => {
    vi.useFakeTimers({ now: AUTH_DATE * 1000 });
    const raw = extractInitData('https://app.example/#WebAppData=' + encodeURIComponent(FORM_RAW));
    expect(raw).toBe(FORM_RAW);
    await expect(validate(raw, TOKEN)).resolves.toMatchObject({
      query_id: 'literal+plus',
      user: { id: '9223372036854775807', first_name: 'Кот 🐈 + %20' },
      chat: { id: '-9223372036854775808', type: 'CHAT' },
    });
  });

  it('checks the signature before interpreting user JSON', async () => {
    const badJson = RAW.replace(/user=[^&]+/, 'user=%7B');
    expect(() => parse(badJson)).toThrow(expect.objectContaining({ code: 'invalid_payload' }));
    await expect(validate(badJson, TOKEN)).rejects.toMatchObject({ code: 'invalid_signature' });
  });

  it('enforces the default age boundary and accepts custom and disabled expiry', async () => {
    vi.useFakeTimers({ now: (AUTH_DATE + 3600) * 1000 });
    await expect(safeValidate(RAW, TOKEN)).resolves.toMatchObject({ ok: true });
    vi.setSystemTime((AUTH_DATE + 3601) * 1000);
    await expect(safeValidate(RAW, TOKEN)).resolves.toMatchObject({ ok: false, error: { code: 'expired' } });
    for (const expiresIn of [7200, 0]) {
      await expect(safeValidate(RAW, TOKEN, { expiresIn })).resolves.toMatchObject({ ok: true });
    }
  });

  it.each([
    ['%68ash=another', 'duplicate_parameter'],
    ['%75ser=another', 'duplicate_parameter'],
    ['new=%FF', 'malformed_parameters'],
    ['new=%0Avalue', 'malformed_parameters'],
    ['missingEquals', 'malformed_parameters'],
  ])('rejects an appended %s', async (suffix, code) => {
    await expect(safeValidate(RAW + '&' + suffix, TOKEN)).resolves.toMatchObject({ ok: false, error: { code } });
  });

  it('returns typed errors for missing and malformed hashes', async () => {
    await expect(safeValidate('auth_date=1', TOKEN)).resolves.toMatchObject({ ok: false, error: { code: 'missing_hash' } });
    await expect(safeValidate('auth_date=1&hash=broken', TOKEN)).resolves.toMatchObject({ ok: false, error: { code: 'invalid_hash' } });
  });

  it('keeps invalid configuration distinct from untrusted client input', async () => {
    await expect(safeValidate(RAW, '')).rejects.toBeInstanceOf(TypeError);
    await expect(safeValidate(RAW, TOKEN, { expiresIn: -1 })).rejects.toBeInstanceOf(RangeError);
  });
});

describe('extractInitData', () => {
  const fragment = 'WebAppData=' + encodeURIComponent(RAW) + '&WebAppPlatform=web';
  const url = 'https://example.com/#' + fragment;

  it('extracts only the WebAppData field and preserves its inner encoding', () => {
    expect(extractInitData(new URL(url))).toBe(RAW);
  });

  it.each([
    [url + '&WebApp%44ata=another', 'duplicate_parameter'],
    [url + '&WebAppPlatform=ios', 'duplicate_parameter'],
    [url + '&extra=%FF', 'malformed_parameters'],
    ['https://example.com/?WebAppData=not-a-fragment', 'missing_web_app_data'],
    ['/relative#' + fragment, 'invalid_url'],
  ])('rejects an invalid launch URL', (input, code) => {
    expect(() => extractInitData(input)).toThrow(expect.objectContaining({ code }));
  });
});
