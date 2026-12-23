# @mwa.js/bridge

Типизированные команды, запросы и подписки на события клиента MAX.

```sh
npm install @mwa.js/bridge
```

```ts
import { isMWA, request } from '@mwa.js/bridge';

if (isMWA()) {
  const size = await request('WebAppGetViewportSize');
  console.log(size);
}
```

`postEvent()` отправляет команду без ожидания ответа, `request()` возвращает Promise, а `onEvent()` подписывает обработчик и возвращает функцию отписки. Используйте нативные имена команд и событий MAX.

Bridge самостоятельно связывается с клиентом MAX. Импорт пакета совместим с SSR.

`retrieveLaunchParams().initDataUnsafe` содержит данные для отображения. Идентификаторы `user.id` и `chat.id` передаются десятичными строками. Для авторизации отправляйте на сервер исходную строку `retrieveRawInitData()`.

[Документация](https://max-web-apps.github.io/mwa.js/packages/bridge/) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/bridge/LICENSE)
