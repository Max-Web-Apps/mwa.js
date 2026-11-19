import { launchParams } from '@mwa.js/sdk';

export async function requestUserId(): Promise<string> {
  const raw = launchParams()?.initData;
  if (!raw) throw new Error('Данные запуска MAX недоступны.');

  const response = await fetch('/api/validate', {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=UTF-8' },
    body: raw,
  });
  if (!response.ok) throw new Error('Сервер не подтвердил данные запуска.');

  const { userId } = await response.json() as { userId: string };
  return userId;
}
