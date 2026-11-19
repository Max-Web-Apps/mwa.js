# Запрос контакта

`requestContact()` открывает нативный запрос номера телефона. По успешному запросу Bridge возвращает `ContactInfo` с полями `phone`, `authDate` и `hash`. Пользователь может отклонить запрос. [Запрос номера телефона в MAX](https://dev.max.ru/docs/webapps/bridge)

```ts
import { requestContact, supports } from '@mwa.js/sdk';

export async function readPhone() {
  if (!supports('requestContact')) return;
  try {
    const { phone } = await requestContact();
    return phone;
  } catch {
    return undefined;
  }
}
```

Запрашивайте контакт после действия пользователя. Для проверки запуска используйте отдельно [исходную строку initData](/platform/authorization).
