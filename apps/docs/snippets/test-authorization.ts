import { createHmac } from 'node:crypto';

const userId = '9223372036854775807';
const params: [string, string][] = [
  ['auth_date', String(Math.floor(Date.now() / 1000))],
  ['user', '{"id":' + userId + ',"first_name":"SDK Test"}'],
];
const launchParams = params.map(([key, value]) => key + '=' + value).sort().join('\n');
const secret = createHmac('sha256', 'WebAppData').update('fixture-token').digest();
const hash = createHmac('sha256', secret).update(launchParams).digest('hex');
const raw = [...params, ['hash', hash] as const]
  .map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');

const response = await fetch('http://127.0.0.1:3001/api/validate', {
  method: 'POST',
  headers: { 'content-type': 'text/plain;charset=UTF-8' },
  body: raw,
});
if (!response.ok) throw new Error('Проверка не прошла, HTTP ' + response.status);

const data: unknown = await response.json();
if (!data || typeof data !== 'object' || !('userId' in data) || data.userId !== userId) {
  throw new Error('Сервер вернул неожиданный идентификатор.');
}
console.log(JSON.stringify(data));
