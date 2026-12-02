# Запрос контакта

`requestContact()` открывает нативный запрос номера телефона. По успешному запросу Bridge возвращает `ContactInfo` с полями `phone`, `authDate` и `hash`. Пользователь может отклонить запрос. [Запрос номера телефона в MAX](https://dev.max.ru/docs/webapps/bridge)

```ts
import { safeRequestContact } from '@mwa.js/sdk';

export async function readPhone() {
  if (!safeRequestContact.isSupported()) return;

  const result = await safeRequestContact();
  if (result.ok) return result.data.phone;

  console.error(result.error.error.code);
}
```

Обе функции предоставляют `isSupported()`. `requestContact()` отклоняет Promise при ошибке клиента. `safeRequestContact()` возвращает `Result`: данные доступны в `result.data` при `result.ok === true`, а нативный код отказа MAX — в `result.error.error.code` при `result.ok === false`. Ошибки использования SDK и ошибки транспорта по-прежнему отклоняют Promise `safeRequestContact()`.

Запрашивайте контакт после действия пользователя. Для проверки запуска используйте отдельно [исходную строку initData](/platform/authorization).
