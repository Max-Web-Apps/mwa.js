# Хранилища

`deviceStorage` сохраняет данные мини-приложения на устройстве. `secureStorage` предоставляет защищённое хранилище MAX. Вызов `isSupported()` на хранилище возвращает `true`, если доступны все его операции. Для конкретной операции используйте её `isSupported()`, например `deviceStorage.getItem.isSupported()`. Хранилища доступны на Android, iOS и desktop при наличии соответствующего менеджера.

| Операция | Параметры | Результат |
| --- | --- | --- |
| `setItem` | `key: string, value: string` | Promise с `{ status: 'updated' }` |
| `getItem` | `key: string` | Promise с `{ key: string, value: string }` |
| `removeItem` | `key: string` | Promise с `{ status: 'removed' }` |
| `clear` | Без параметров | `Promise<unknown>` с ответом Bridge |

```ts
import { deviceStorage, secureStorage } from '@mwa.js/sdk';

export async function savePreferences(theme: string, sessionId: string) {
  try {
    if (deviceStorage.setItem.isSupported()) {
      await deviceStorage.setItem('theme', theme);
    }
    if (secureStorage.setItem.isSupported()) {
      await secureStorage.setItem('sessionId', sessionId);
    }
  } catch (error) {
    console.error('Не удалось сохранить данные', error);
  }
}
```

При несовпадении ключа чтения или статуса операции Bridge отклоняет запрос с кодом `invalid_response`.

`clear()` очищает всё соответствующее хранилище мини-приложения. Для отдельных записей используйте `removeItem(key)`. [Хранилища MAX Bridge](https://dev.max.ru/docs/webapps/bridge)
