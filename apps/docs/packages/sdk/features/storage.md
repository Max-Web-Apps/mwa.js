# Хранилища

`deviceStorage` сохраняет данные мини-приложения на устройстве. `secureStorage` предоставляет защищённое хранилище MAX. Проверяйте каждый метод перед вызовом. SDK разрешает вызовы этих методов на Android, iOS и desktop при наличии соответствующего менеджера.

| Операция | Параметры | Результат |
| --- | --- | --- |
| `setItem` | `key: string, value: string` | Promise с `{ status: 'updated' \| 'removed' }` |
| `getItem` | `key: string` | Promise с `{ key, value }` |
| `removeItem` | `key: string` | Promise с `{ status: 'updated' \| 'removed' }` |
| `clear` | Без параметров | Promise с ответом Bridge |

```ts
import { deviceStorage, secureStorage, supports } from '@mwa.js/sdk';

export async function savePreferences(theme: string, sessionId: string) {
  try {
    if (supports('DeviceStorage.setItem')) {
      await deviceStorage.setItem('theme', theme);
    }
    if (supports('SecureStorage.setItem')) {
      await secureStorage.setItem('sessionId', sessionId);
    }
  } catch (error) {
    console.error('Не удалось сохранить данные', error);
  }
}
```

`clear()` очищает всё соответствующее хранилище мини-приложения. Для отдельных записей используйте `removeItem(key)`. [Хранилища MAX Bridge](https://dev.max.ru/docs/webapps/bridge)
