# Пакеты

Установите нужный пакет из npm, например `npm install @mwa.js/sdk`. Пакеты содержат сборки ESM и CommonJS и декларации TypeScript.

| Пакет | Когда использовать |
| --- | --- |
| [`@mwa.js/sdk`](/packages/sdk/) | Инициализация клиента, реактивное состояние и типизированные обёртки |
| [`@mwa.js/bridge`](/packages/bridge/) | Прямые вызовы собственного `MaxWebApp` и определение возможностей клиента |
| [`@mwa.js/init-data`](/packages/init-data/) | Извлечение и серверная проверка данных запуска |
| [`@mwa.js/sdk-react`](/packages/sdk-react) | Подписка на состояние из React |
| [`@mwa.js/sdk-vue`](/packages/sdk-vue) | Подписка из Vue |
| [`@mwa.js/sdk-svelte`](/packages/sdk-svelte) | Svelte store из состояния SDK |
| [`@mwa.js/sdk-solid`](/packages/sdk-solid) | Solid accessor из состояния SDK |

SDK экспортирует API пакета Bridge. Каждый адаптер экспортирует клиентский SDK и собственный `useComputed`. Серверную валидацию импортируйте на стороне Node.js. [Пример авторизации](/platform/authorization)
