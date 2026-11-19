# @mwa.js/bridge

Типизированный доступ к транспорту, методам и менеджерам мини-приложений MAX.

```sh
npm install @mwa.js/bridge
```

```ts
import { getWebApp, isMMA, supports } from '@mwa.js/bridge';

const webApp = getWebApp();
if (webApp && isMMA(webApp) && supports('getViewportSize', webApp)) {
  const size = await webApp.getViewportSize?.();
  console.log(size);
}
```

Bridge самостоятельно связывается с клиентом MAX. Импорт пакета совместим с SSR.

[Документация](https://max-web-apps.github.io/mwa.js/packages/bridge/) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/bridge/LICENSE)
