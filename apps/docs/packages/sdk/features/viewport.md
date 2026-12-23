# Область просмотра

После `init()` проверьте `viewport.isSupported()` и дождитесь `viewport.mount()`. `mount()` возвращает `Promise<void>` и загружает начальные размеры. `viewport.isMounted()` сообщает, смонтирован ли компонент.

```ts
import { viewport } from '@mwa.js/sdk';

export async function showViewport(label: HTMLElement) {
  if (!viewport.isSupported()) return;

  try {
    await viewport.mount();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return;
    throw error;
  }
  label.textContent = `${viewport.width()} × ${viewport.height()}`;

  return () => viewport.unmount();
}
```

Если `viewport.unmount()` или очистка SDK произошли до ответа клиента, ожидающий `mount()` отклоняется с `AbortError`. Остальные ошибки следует обрабатывать отдельно.

## Обновления

`viewport.width()` и `viewport.height()` возвращают строки или `undefined`, пока компонент не смонтирован. На каждое значение можно подписаться отдельно. На смонтированном компоненте вызовите `await viewport.refresh()`, чтобы обновить оба значения и получить `{ width, height }`. Если запросы выполняются одновременно, состояние обновляет только последний запрос текущего монтирования. При завершении работы с компонентом вызовите `viewport.unmount()`. [Состояние и подписки](/packages/sdk/state)
