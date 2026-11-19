# @mwa.js/bridge

Самостоятельный типизированный Bridge для клиента MAX. Начните с [быстрого старта](/platform/getting-started). Bridge можно использовать напрямую до инициализации клиентского SDK.

## Окружение и данные запуска

| Функция | Результат |
| --- | --- |
| `getWebApp(options?)` | Собственный `MaxWebApp`, если доступны контекст запуска и транспорт, или `undefined` |
| `isMMA(webApp?)` | Есть ли непустая строка данных запуска |
| `retrieveLaunchParams(webApp?)` | `LaunchParams` с исходной строкой и метаданными клиента |
| `supports(method, webApp?)` | Доступен ли указанный метод в этом клиенте |

При отсутствии строки запуска `retrieveLaunchParams` выбрасывает `MaxEnvironmentError`. `getWebApp()` можно вызывать во время SSR. Наличие собственного Bridge и непустых данных запуска позволяет выбрать интерфейс, а подлинность данных проверяет [сервер](/packages/init-data/validation).

<<< @/snippets/bridge.ts

Читайте [справочник методов](/packages/bridge/methods), [список менеджеров](/packages/bridge/managers) и [разбор полей запуска](/platform/launch).
