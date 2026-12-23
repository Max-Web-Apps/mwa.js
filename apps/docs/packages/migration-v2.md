# Миграция с v1 на v2

При обновлении с `@mwa.js/*` 1.x проверьте импорты `isMMA`, сравнения идентификаторов, обращения к `window.WebApp` и вызовы `viewport.mount()`. Если у вас есть серверная проверка `initData`, обновите и [тестовые данные для авторизации](#validation).

## 1. Обновите зависимости

Обновляйте вместе те пакеты `@mwa.js/*`, которые уже используются в приложении. Команды ниже рассчитаны на опубликованную версию 2.x. Проверить её наличие можно командой `npm view @mwa.js/sdk@2 version`.

::: code-group

```sh [npm]
npm install @mwa.js/sdk@2
```

```sh [pnpm]
pnpm add @mwa.js/sdk@2
```

:::

Если вы импортируете `@mwa.js/bridge` напрямую, добавьте `@mwa.js/bridge@2` в ту же команду. Для React, Vue, Svelte или Solid обновите и [адаптер](/packages/). Например, для React:

```sh
npm install @mwa.js/sdk@2 @mwa.js/sdk-react@2
```

На сервере с Node.js 24 обновите `@mwa.js/init-data` командой `npm install @mwa.js/init-data@2`. Сохраните обновлённый файл блокировки зависимостей.

## 2. Замените `isMMA()` на `isMWA()`

В v1.1 появилось имя `isMWA()`. В v2 устаревший экспорт `isMMA` удалён из SDK, Bridge и всех четырёх адаптеров. Если вы уже используете `isMWA()`, этот шаг можно пропустить.

```diff
- import { init, isMMA } from '@mwa.js/sdk';
+ import { init, isMWA } from '@mwa.js/sdk';

- if (isMMA()) init();
+ if (isMWA()) init();
```

Порядок [инициализации](/packages/sdk/initialization) не изменился. При SSR вызывайте `init()` на клиенте. Если сессия живёт до закрытия страницы, достаточно `init()`. При размонтировании приложения по-прежнему можно вызвать функцию, полученную через `const cleanup = init()`.

## 3. Используйте строки для ID пользователя и чата

В `initData.unsafe()` и `launchParams()?.initDataUnsafe` поля `user.id` и `chat.id` теперь имеют тип `string`. На сервере `validate()` и раньше возвращала строковые ID.

```diff
- const selectedUsers = new Set<number>([42]);
+ const selectedUsers = new Set<string>(['42']);

  const userId = initData.unsafe()?.user?.id;
  const selected = userId !== undefined && selectedUsers.has(userId);

- const isCurrentChat = initData.unsafe()?.chat?.id === -100;
+ const isCurrentChat = initData.unsafe()?.chat?.id === '-100';
```

Проверьте также ключи `Map`, схемы ответов API и сохранённые значения. `Number('9007199254740993')` округляет ID до `9007199254740992`. Если старый клиент уже сохранил округлённое число, запросите точный ID заново из проверенных сервером данных.

В тестовых объектах `MaxWebApp` указывайте ID в кавычках:

<<< @/snippets/migration-v2.ts

Изменение типа относится к разобранным данным. Для [авторизации](/platform/authorization) передавайте на сервер исходную строку `initData.raw()` без повторной сериализации.

## 4. Уберите зависимость от `window.WebApp`

В v1 TypeScript описывал `window.WebApp` как полноценный `MaxWebApp`. В v2 это глобальное объявление удалено. В нативном WebView Bridge временно устанавливает `window.WebApp.sendEvent` для приёма ответов и событий. В iframe используется `postMessage`.

| Если код обращался к… | Что использовать в v2 |
| --- | --- |
| `window.WebApp?.platform` | `launchParams()?.platform` после `init()` |
| `window.WebApp?.initData` | `initData.raw()` после `initData.restore()` или `retrieveRawInitData()` из Bridge |
| `window.WebApp?.getViewportSize?.()` | `request('WebAppGetViewportSize')` из Bridge |
| `window.WebApp` для подстановки в тестах | `init({ webApp })` с объектом типа `MaxWebApp` |

Для прямых вызовов используйте [команды и события Bridge](/packages/bridge/methods). Настройка `targetOrigin` для iframe сохранилась.

## 5. Обработайте отмену `viewport.mount()`

В v1 ожидание `viewport.mount()` могло завершиться успешно без размеров. В v2, если до получения ответа произошли `viewport.unmount()`, очистка сессии или повторный `init()`, ожидающий вызов отклоняется с `AbortError`. При отмене завершите обновление интерфейса. Остальные ошибки передайте обработчику приложения.

<<< @/snippets/viewport.ts

## 6. Проверьте авторизацию на сервере {#validation}

При разборе `initData` клиент и сервер декодируют значения один раз. В тестовых данных кодируйте буквальный плюс как `%2B`.

| Значение в исходной строке | После декодирования в v2 |
| --- | --- |
| `a+b` или `a%20b` | `a b` |
| `a%2Bb` | `a+b` |
| `a%252Bb` | `a%2Bb` |

Если `expiresIn > 0`, сервер отклоняет `auth_date` более чем на 60 секунд в будущем с кодом `invalid_auth_date`. При такой ошибке проверьте часы сервера и время в тестовых данных. Срок действия по умолчанию — 3600 секунд. `expiresIn: 0` отключает обе проверки времени, [проверка подписи](/packages/init-data/validation) остаётся обязательной.

## 7. Проверьте интеграцию

- Запустите проверку типов и убедитесь, что в сборке нет импортов `isMMA` и сравнений ID с числами.
- Проверьте вход с пробелами и знаком `+` в имени, а также с ID `9223372036854775807`. Сравните **всю строку** ID на клиенте и сервере.
- Закройте экран во время загрузки размеров. Отмена не должна приводить к необработанной ошибке или обновлению уже закрытого экрана.
- Если используются [камера и микрофон](/packages/bridge/managers), проверьте `supports('PermissionsManager.init')` из Bridge. В v2 поддержка ограничена Android и веб-клиентом.
- В тестах [хранилищ](/packages/sdk/features/storage) возвращайте запрошенный ключ из `getItem()`, статус `updated` при записи и `removed` при удалении. При несовпадении Bridge отклоняет запрос с кодом `invalid_response`.
