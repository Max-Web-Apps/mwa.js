# @mwa.js/bridge

Типизированные команды, запросы и подписки на события клиента MAX.

```sh
npm install @mwa.js/bridge
```

```ts
import { isMMA, request } from '@mwa.js/bridge';

if (isMMA()) {
  const size = await request('WebAppGetViewportSize');
  console.log(size);
}
```

`postEvent()` отправляет команду без ожидания ответа, `request()` возвращает Promise, а `onEvent()` подписывает обработчик и возвращает функцию отписки. Используйте нативные имена команд и событий MAX.

Bridge самостоятельно связывается с клиентом MAX. Импорт пакета совместим с SSR.

[Документация](https://max-web-apps.github.io/mwa.js/packages/bridge/) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/bridge/LICENSE)
