# Переход на собственный Bridge

Имя функции проверки окружения — `isMMA`.

```ts
import { init, isMMA } from '@mwa.js/sdk';

if (isMMA()) {
  const dispose = init();
}
```

Удалите подключение CDN из HTML и загрузчик скрипта приложения. После импорта SDK вызовите `init()` на клиенте.

В тестах и локальном демо передавайте `init({ webApp })`. Для iframe с ограниченным referrer используйте `targetOrigin`. [Транспорт и настройки](/platform/transport)

`retrieveLaunchParams()` читает параметры URL. `getWebApp()` создаёт собственный объект при наличии транспорта. Прямое чтение глобального объекта замените обращением к `getWebApp()`.

Для авторизации отправляйте `launchParams()?.initData` на сервер. [Авторизация](/platform/authorization)
