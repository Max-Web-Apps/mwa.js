# Область просмотра

`viewport.refresh()` запрашивает размеры области просмотра у клиента. Результат содержит строки `width` и `height`. Размеры также публикуются в `viewport.size`.

```ts
import { supports, viewport } from '@mwa.js/sdk';

export async function readViewport() {
  if (!supports('getViewportSize')) return;
  try {
    const { width, height } = await viewport.refresh();
    return width + ' × ' + height;
  } catch (error) {
    console.error('Не удалось получить размеры', error);
  }
}
```

## Обновления

Снимок `viewport.size()` равен `undefined` до первого успешного запроса. Вызывайте `refresh()`, когда приложению требуются актуальные данные. Если несколько запросов выполняются одновременно, состояние обновляет результат последнего запроса текущей сессии. [Состояние и подписки](/packages/sdk/state)
