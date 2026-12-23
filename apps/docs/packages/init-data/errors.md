# Ошибки и настройки

`InitDataError` содержит свойство `code`. У `validate` и `parse` ошибку можно обработать в `catch`. У `safeValidate` она находится в поле `error` результата с `ok: false`.

| Код | Причина |
| --- | --- |
| `invalid_url` | В `extractInitData` передан некорректный или относительный URL |
| `missing_web_app_data` | Во фрагменте нет непустого `WebAppData` |
| `malformed_parameters` | Нарушен формат параметров или percent encoding |
| `duplicate_parameter` | Параметр повторяется после декодирования |
| `missing_hash`, `invalid_hash` | Хеш отсутствует или имеет неверный формат |
| `invalid_signature` | Подпись не совпала |
| `invalid_auth_date` | `auth_date` отсутствует, имеет неверный формат или при `expiresIn > 0` находится более чем на 60 секунд в будущем |
| `expired` | Возраст данных превышает `expiresIn` |
| `invalid_payload` | Некорректный JSON или структура пользователя либо чата |

```ts
import { safeValidate } from '@mwa.js/init-data';

export async function checkLaunch(raw: string, botToken: string) {
  const result = await safeValidate(raw, botToken);
  if (!result.ok && result.error.code === 'expired') {
    return 'Откройте мини-приложение заново';
  }
  return result.ok ? 'Данные подтверждены' : 'Данные запуска отклонены';
}
```

Пустой токен вызывает `TypeError`. Некорректный `expiresIn` вызывает `RangeError`. Проверяйте конфигурацию отдельно от обработки входных данных. [Проверка подписи](/packages/init-data/validation)
