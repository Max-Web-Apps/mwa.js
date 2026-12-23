# Проверка подписи

Передавайте в `validate` исходную строку и токен бота MAX. Серверный пакет декодирует параметры, исключает `hash`, сортирует остальные ключи и проверяет подпись через HMAC-SHA256. Только после успешной проверки подписи он интерпретирует вложенные данные пользователя и чата. [Алгоритм MAX](https://dev.max.ru/docs/webapps/validation)

## validate и safeValidate

`validate` возвращает `InitData` или отклоняет Promise. `safeValidate` удобен для обычного разбора запроса. При ошибке входных данных он возвращает `{ ok: false, error }`. При успешной проверке возвращает `{ ok: true, data }`. Ошибки конфигурации и среды выполнения отклоняют Promise и в этом варианте.

<<< @/snippets/authorization-server.ts

## Срок действия

`expiresIn` задаёт максимально допустимый возраст в секундах. По умолчанию применяется один час. Для своего сценария можно указать другое целое неотрицательное значение. При `expiresIn > 0` значение `auth_date` более чем на 60 секунд в будущем отклоняется с `invalid_auth_date`. `expiresIn: 0` отключает проверку времени, а проверка подписи остаётся включённой.

```ts
import { validate } from '@mwa.js/init-data';

export function validateRecentLaunch(raw: string, botToken: string) {
  return validate(raw, botToken, { expiresIn: 300 });
}
```

Проверьте протокол целиком по [руководству авторизации](/platform/authorization). Для диагностики используйте [коды ошибок](/packages/init-data/errors).
