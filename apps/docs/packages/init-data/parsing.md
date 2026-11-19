# Извлечение и парсинг

## Из URL запуска

`extractInitData(url)` принимает абсолютный URL в виде строки или объекта `URL`. Функция читает фрагмент после `#` и возвращает значение `WebAppData`, сохраняя внутреннюю кодировку параметров. Фрагмент остаётся в браузере при обычном HTTP-запросе. Если используется URL, приложение должно передать его или извлечённые данные явно.

```ts
import { extractInitData, parse } from '@mwa.js/init-data';

export function inspectLaunch(url: URL) {
  const raw = extractInitData(url);
  const data = parse(raw);
  return { authDate: data.auth_date, hasUser: data.user !== undefined };
}
```

Если у клиента есть `launchParams()?.initData`, передавайте эту исходную строку напрямую. [Параметры запуска](/platform/launch)

## Структура результата

`parse(raw)` проверяет формат параметров, разбирает профили и чат и возвращает `InitData`. `auth_date` — целое Unix-время в секундах. Поля `user`, `chat`, `query_id`, `ip` и `start_param` могут отсутствовать. Поля профиля вроде `username` и `photo_url` могут содержать `null`.

Идентификаторы `user.id` и `chat.id` — десятичные строки. Такое представление сохраняет точность знаковых 64-битных значений. Для авторизации используйте [validate или safeValidate](/packages/init-data/validation).
