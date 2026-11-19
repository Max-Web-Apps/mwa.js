# Подтверждение закрытия

MAX может запросить подтверждение закрытия мини-приложения. Включайте его, когда пользователь ещё не сохранил изменения.

```ts
import {
  disableClosingConfirmation,
  enableClosingConfirmation,
  supports,
} from '@mwa.js/sdk';

export function setUnsavedChanges(dirty: boolean) {
  if (dirty && supports('enableClosingConfirmation')) {
    enableClosingConfirmation();
  } else if (!dirty && supports('disableClosingConfirmation')) {
    disableClosingConfirmation();
  }
}
```

Обе функции отправляют команды без возвращаемого результата. Вызовите `disableClosingConfirmation()` после сохранения, пока SDK инициализирован. [Подтверждение закрытия в MAX](https://dev.max.ru/docs/webapps/bridge)
