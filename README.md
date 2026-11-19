# mwa.js

TypeScript SDK для мини-приложений MAX. Включает типизированный Bridge, серверную проверку данных запуска и адаптеры для React, Vue, Svelte и Solid.

```sh
npm install @mwa.js/sdk
```

[Документация](https://max-web-apps.github.io/mwa.js/) · [Быстрый старт](https://max-web-apps.github.io/mwa.js/platform/getting-started.html) · [Пакеты](https://max-web-apps.github.io/mwa.js/packages/) · [Демо с имитацией MAX](https://max-web-apps.github.io/max-web-app-example/?mock=1) · [Исходники демо](https://github.com/Max-Web-Apps/max-web-app-example)

SDK использует собственный транспорт MAX. Проверка окружения доступна через `isMMA()`. Для авторизации передавайте исходную строку `initData` на сервер и проверяйте её с помощью `@mwa.js/init-data`. [Руководство по авторизации](https://max-web-apps.github.io/mwa.js/platform/authorization.html)

Для разработки SDK используйте Node.js 24 и версию pnpm из корневого `package.json`. Команды проверки описаны в [AGENTS.md](./AGENTS.md), процедура выпуска — в [RELEASING.md](./RELEASING.md).

Проект использует архитектуру [tma.js](https://github.com/Telegram-Mini-Apps/tma.js) как образец. Лицензия MIT включена в дистрибутив каждого пакета.

## Использование ИИ

Часть кода, тестов и документации подготовлена с помощью [OpenAI Codex](https://openai.com/codex/). Сгенерированные материалы могут содержать ошибки.
