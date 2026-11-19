import type { AddressInfo } from 'node:net';

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { AUTH_DATE, RAW, TOKEN } from '../../../test/fixture.js';
import { createValidationServer } from './authorization-server.js';

const server = createValidationServer(TOKEN);
let url: string;

beforeEach(async () => {
  vi.spyOn(Date, 'now').mockReturnValue(AUTH_DATE * 1000);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/validate';
});
afterEach(async () => {
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

it('accepts raw signed data over HTTP and returns the verified user ID', async () => {
  const response = await fetch(url, { method: 'POST', body: RAW });
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ userId: '9007199254740993' });
});

it('rejects altered input and requests over the body limit', async () => {
  const tampered = await fetch(url, { method: 'POST', body: RAW.replace('max-fixture', 'modified') });
  expect(tampered.status).toBe(401);
  expect(await tampered.json()).toEqual({ error: 'invalid_init_data' });
  const large = await fetch(url, { method: 'POST', body: 'a'.repeat(65537) });
  expect(large.status).toBe(413);
  expect(await large.json()).toEqual({ error: 'body_too_large' });
});
