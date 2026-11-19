# @mwa.js/sdk

Клиентский SDK связывает приложение с MAX через собственный Bridge. Он предоставляет инициализацию, состояние интерфейса и функции для нативных действий.

```ts
import { init, launchParams } from '@mwa.js/sdk';

const dispose = init();
const platform = launchParams()?.platform;
// Вызовите dispose при размонтировании.
```

## Основы

- [Инициализация и очистка](/packages/sdk/initialization)
- [Состояние и подписки](/packages/sdk/state)
- [Bridge и дополнительные методы](/packages/bridge/methods)

## Возможности

- [Кнопка «Назад»](/packages/sdk/features/back-button)
- [Область просмотра](/packages/sdk/features/viewport)
- [Подтверждение закрытия](/packages/sdk/features/closing)
- [Ссылки и загрузка файлов](/packages/sdk/features/links)
- [Запрос контакта](/packages/sdk/features/contact)
- [Сканирование QR-кода](/packages/sdk/features/qr)
- [Шеринг](/packages/sdk/features/sharing)
- [Хранилища](/packages/sdk/features/storage)
