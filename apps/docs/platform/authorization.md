# Авторизация пользователя

Клиент передаёт серверу исходную строку из `initData.raw()` без повторного кодирования или сериализации. Сервер проверяет подпись токеном бота, проверяет возраст данных и читает ID пользователя из подтверждённого результата. Используйте этот ID для создания серверной сессии. [Правила валидации MAX](https://dev.max.ru/docs/webapps/validation)

## Отправка данных из клиента

Установите `@mwa.js/sdk` и при монтировании приложения вызовите `init()`, затем `initData.restore()`. Пример отправляет исходную строку как `text/plain` на серверный маршрут того же origin.

<<< @/snippets/authorization-client.ts

## Запускаемый пример на Node.js

В отдельном каталоге с Node.js 24 создайте проект и установите серверный пакет.

```sh
npm init -y
npm pkg set type=module
npm install @mwa.js/init-data
```

Сохраните первый фрагмент в `authorization-server.ts`, второй — в `server.ts`. Сервер принимает `POST /api/validate` и возвращает подтверждённый ID пользователя строкой.

<<< @/snippets/authorization-server.ts

<<< @/snippets/authorization-start.ts

## Проверка запроса

Запустите сервер с тестовым токеном.

::: code-group

```powershell [PowerShell]
$env:MAX_BOT_TOKEN = 'fixture-token'
node server.ts
```

```bash [bash]
MAX_BOT_TOKEN=fixture-token node server.ts
```

:::

Сохраните тестовый запрос в `test-authorization.ts` и запустите `node test-authorization.ts` в другом терминале. Скрипт подписывает свежие тестовые данные. Ожидаемый вывод — `{"userId":"9223372036854775807"}`.

<<< @/snippets/test-authorization.ts

## Запуск с ботом MAX

Задайте настоящий токен через `MAX_BOT_TOKEN` на сервере. Направьте HTTPS-маршрут `/api/validate` со стороны приложения на этот обработчик. На клиенте вызовите `requestUserId()` после `initData.restore()`. [Справочник валидации](/packages/init-data/validation)
