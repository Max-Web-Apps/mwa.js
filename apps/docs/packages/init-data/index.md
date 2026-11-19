# @mwa.js/init-data

Парсинг и проверка данных запуска на Node.js 24. Пакет читает исходную строку из клиентского SDK или из `WebAppData` во фрагменте URL. На сервере проверяет подпись и срок действия до использования результата для авторизации.

```ts
import { validate } from '@mwa.js/init-data';

export async function readVerifiedUser(raw: string, botToken: string) {
  const data = await validate(raw, botToken);
  return data.user?.id;
}
```

| Функция | Результат |
| --- | --- |
| `extractInitData(url)` | Исходная строка из полного URL запуска |
| `parse(raw)` | Структура данных без проверки подписи |
| `validate(raw, botToken, options?)` | Подтверждённая структура или исключение |
| `safeValidate(raw, botToken, options?)` | Подтверждённая структура или результат с ошибкой входных данных |

Читайте про [извлечение и парсинг](/packages/init-data/parsing), [подпись](/packages/init-data/validation), [ошибки](/packages/init-data/errors) и [пример HTTP-запроса](/platform/authorization).
