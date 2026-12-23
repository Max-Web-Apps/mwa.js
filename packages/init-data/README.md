# @mwa.js/init-data

Извлечение и серверная проверка подписанных данных запуска MAX.

```sh
npm install @mwa.js/init-data
```

```ts
import { safeValidate } from '@mwa.js/init-data';

export async function verifiedUserId(raw: string): Promise<string | undefined> {
  const token = process.env.MAX_BOT_TOKEN;
  if (!token) throw new Error('Задайте MAX_BOT_TOKEN на сервере');

  const result = await safeValidate(raw, token);
  if (!result.ok) return;
  return result.data.user?.id;
}
```

Передавайте исходную строку `initData` с клиента без повторной сериализации. Проверка подписи выполняется на сервере, где хранится токен бота. Подтверждённые ID возвращаются десятичными строками.

При декодировании `+` означает пробел, `%2B` — буквальный плюс. По умолчанию данные действительны один час; допускается опережение серверных часов на 60 секунд. `expiresIn: 0` отключает проверку времени.

[Документация](https://max-web-apps.github.io/mwa.js/packages/init-data/) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/init-data/LICENSE)
