# События клиента

## Кнопка «Назад»

Клиент отправляет `WebAppBackButtonPressed`. В Bridge на событие подписываются через `onEvent`, а для SDK сначала монтируют `backButton`. Подписка возвращает функцию отписки.

```ts
import { backButton, init } from '@mwa.js/sdk';

export function listenForBack() {
  const cleanup = init();
  if (!backButton.isSupported()) return cleanup;

  backButton.mount();
  const unsubscribe = backButton.onClick(() => history.back());

  return () => {
    unsubscribe();
    cleanup();
  };
}
```

## Ответ на запрос

Ответ содержит `requestId`. Bridge удаляет ожидающий запрос и останавливает его таймер перед завершением Promise. Поздний или повторный ответ игнорируется.

В iframe принимаются строки JSON от непосредственного родителя с ожидаемым origin. В WebView callback получает имя и строку JSON отдельными аргументами. [Транспорт](/platform/transport)
