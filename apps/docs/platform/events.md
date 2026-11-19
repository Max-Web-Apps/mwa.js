# События клиента

## Кнопка «Назад»

Клиент отправляет `WebAppBackButtonPressed`. Подписка в SDK возвращает функцию очистки.

```ts
import { backButton, init } from '@mwa.js/sdk';

const dispose = init();
const unsubscribe = backButton.onClick(() => history.back());

unsubscribe();
dispose();
```

## Ответ на запрос

Ответ содержит `requestId`. Bridge удаляет ожидающий запрос и останавливает его таймер перед завершением Promise. Поздний или повторный ответ игнорируется.

В iframe принимаются строки JSON от непосредственного родителя с ожидаемым origin. В WebView callback получает имя и строку JSON отдельными аргументами. [Транспорт](/platform/transport)
