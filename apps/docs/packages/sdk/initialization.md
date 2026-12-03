# Инициализация SDK

## Начало сессии

Вызовите `init(options?)` после монтирования приложения на клиенте. Для проверки окружения используйте `isMWA()`. После `init()` вызовите `initData.restore()`, чтобы прочитать исходную строку запуска и данные для отображения.

`isMMA()` сохранена как устаревший алиас `isMWA()` для совместимости.

```ts
import { init, initData, isInitialized, isMWA, launchParams } from '@mwa.js/sdk';

export function mount() {
  if (!isMWA()) return;

  const dispose = init();
  initData.restore();
  console.log(isInitialized(), launchParams()?.platform);
  return dispose;
}
```

`init()` возвращает функцию `dispose`. Она снимает обработчики SDK и сбрасывает параметры запуска, данные и состояние компонентов. Повторный `init()` закрывает предыдущую сессию. Ранее полученная функция очистки действует только на свою сессию.

## Параметры и тестирование

- `webApp` — подставной объект для тестов. Импортируйте тип `MaxWebApp` из `@mwa.js/sdk` и передайте объект в `init({ webApp })`.
- `targetOrigin` — origin родительского окна MAX. Передайте его в `init({ targetOrigin })`, если SDK в iframe не может определить его автоматически. [Транспорт MAX](/platform/transport)

```ts
import { init, initData, type MaxWebApp } from '@mwa.js/sdk';

const webApp: MaxWebApp = {
  initData: 'auth_date=0',
  initDataUnsafe: { auth_date: 0 },
  platform: 'android',
};
const dispose = init({ webApp });
initData.restore();
// Вызовите dispose после теста.
```

## SSR

Пакет можно импортировать на сервере. До инициализации `isInitialized()` возвращает `false`, а `launchParams()` — `undefined`. Из состояния формируйте исходный SSR-снимок, а инициализацию запускайте в клиентском эффекте или хуке монтирования.

## Доступность и ошибки

После `init()` проверяйте поддержку на нужной функции или компоненте: например, `openLink.isSupported()` или `backButton.isSupported()`. Без активной сессии эти проверки возвращают `false`. Перед использованием `backButton`, `closingBehavior` или `viewport` вызовите `mount()` на нужном компоненте. Для `viewport` дождитесь завершения `mount()`.

| Ошибка | Когда возникает |
| --- | --- |
| `MaxEnvironmentError`, `max_environment_unavailable` | Недоступны данные запуска или транспорт MAX |
| `NotInitializedError`, `sdk_not_initialized` | Вызвана операция SDK до `init()` или после очистки |
| `NotMountedError`, `component_not_mounted` | Вызвана операция компонента, который требует `mount()` |
| `MethodUnsupportedError`, `method_unsupported` | Операция недоступна на текущем клиенте |
| Ошибка Bridge с `error.code` | Вызов дошёл до Bridge и клиент завершил его ошибкой |

Перехватывайте ошибки SDK и отклонения Promise вокруг самого вызова. См. [примеры SDK](/packages/sdk/) и [ошибки Bridge](/packages/bridge/methods).
