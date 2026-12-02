# Команды, запросы и подписки

Функции `@mwa.js/bridge` принимают нативные имена MAX, например `WebAppOpenLink`. Их можно вызывать без инициализации SDK. Поля команд перечислены в [справочнике протокола](/platform/commands).

## Отправка команды

`postEvent(command, payload, options?)` отправляет команду без ожидания ответа. Укажите поля, предусмотренные выбранной командой.

```ts
import { postEvent } from '@mwa.js/bridge';

export function openHelp() {
  postEvent('WebAppOpenLink', { url: 'https://example.com/help' });
}
```

## Запрос и ответ {#request}

`request(command, payload?, options?)` отправляет команду и возвращает Promise с типизированным ответом. Поля `payload` зависят от команды. Для команды без полей можно опустить `payload` или передать `undefined`, чтобы указать `options`. Bridge добавляет `requestId` и сопоставляет по нему ответ с запросом.

```ts
import { request } from '@mwa.js/bridge';

export function readViewport(targetOrigin: string) {
  return request('WebAppGetViewportSize', undefined, { targetOrigin });
}
```

Если Bridge не может определить origin родительского окна iframe, передайте его в `options.targetOrigin`. Та же настройка доступна у `postEvent` и `onEvent`. [Настройки транспорта](/platform/transport)

В `request` можно указать `options.timeout` в миллисекундах или `options.signal` (`AbortSignal`). Отмена прекращает ожидание ответа; клиент MAX всё ещё может выполнить отправленную команду.

## Подписка на событие

`onEvent(name, listener, options?)` подписывает обработчик и возвращает функцию отписки. Событие `WebAppBackButtonPressed` не передаёт аргументов. Вызовите отписку, когда обработчик больше не нужен.

```ts
import { onEvent, postEvent } from '@mwa.js/bridge';

export function showBackButton(navigateBack: () => void) {
  const unsubscribe = onEvent('WebAppBackButtonPressed', navigateBack);
  postEvent('WebAppSetupBackButton', { isVisible: true });

  return () => {
    unsubscribe();
    postEvent('WebAppSetupBackButton', { isVisible: false });
  };
}
```

## Доступность и ошибки

Доступность команд зависит от клиента MAX, его версии и разрешений пользователя. В частности, контекст запуска (`WebAppGetLaunchContext`, ответ с `entryPoint: 'tabbar' | 'default'`) доступен на Android с 26.19.2 и на iOS с 26.20.0. Системное меню шеринга (`WebAppShare`) доступно на Android и iOS. [Документация MAX Bridge](https://dev.max.ru/docs/webapps/bridge)

При ошибке MAX запрос отклоняется с объектом вида `{ error: { code, message? } }`. Перехватывайте отклонение Promise: код MAX находится в `error.code` внутри полученного объекта. Ошибки самого транспорта, например неверный `targetOrigin`, имеют собственный `code`. [Транспорт и таймауты](/platform/transport)
