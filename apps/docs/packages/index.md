# Пакеты

Установите нужный пакет из npm, например `npm install @mwa.js/sdk`. Пакеты содержат сборки ESM и CommonJS и декларации TypeScript.

Обновляете существующее приложение? [Миграция с v1 на v2](/packages/migration-v2).

| Пакет | Когда использовать |
| --- | --- |
| [`@mwa.js/sdk`](/packages/sdk/) | Инициализация клиента, реактивное состояние и типизированные обёртки |
| [`@mwa.js/bridge`](/packages/bridge/) | Прямые команды, запросы и подписки на события клиента MAX |
| [`@mwa.js/init-data`](/packages/init-data/) | Извлечение и серверная проверка данных запуска |
| [`@mwa.js/sdk-react`](/packages/sdk-react) | Подписка на состояние из React |
| [`@mwa.js/sdk-vue`](/packages/sdk-vue) | Подписка из Vue |
| [`@mwa.js/sdk-svelte`](/packages/sdk-svelte) | Svelte store из состояния SDK |
| [`@mwa.js/sdk-solid`](/packages/sdk-solid) | Solid accessor из состояния SDK |

Каждый адаптер экспортирует клиентский SDK и собственный `useComputed`. Типы MAX для тестовых объектов, в том числе `MaxWebApp`, доступны из SDK. Функции Bridge для прямого обмена с MAX импортируйте из `@mwa.js/bridge`, а серверную валидацию — на стороне Node.js. [Пример авторизации](/platform/authorization)
