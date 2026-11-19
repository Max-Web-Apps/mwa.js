# Состояние и подписки

`Computed<T>` — функция, которая возвращает текущий снимок состояния. Метод `subscribe(listener)` вызывает обработчик при изменении выбранного значения. Обработчик принимает новое и предыдущее значения, а подписка возвращает функцию отписки.

| Значение | Тип снимка |
| --- | --- |
| `isInitialized` | `boolean` |
| `launchParams` | `LaunchParams \| undefined` |
| `backButton.isVisible` | `boolean` |
| `viewport.size` | `Readonly<ViewportSize> \| undefined` |

```ts
import { backButton } from '@mwa.js/sdk';

export function observeVisibility(render: (visible: boolean) => void) {
  render(backButton.isVisible());
  return backButton.isVisible.subscribe((next, previous) => {
    if (next !== previous) render(next);
  });
}
```

Подписка сообщает о последующих изменениях, поэтому для первого отображения прочитайте значение вызовом функции. Вызовите отписку при размонтировании потребителя. Подписки на состояние и обработчики нативного клика управляются отдельно. `dispose()` сбрасывает состояние, а подписчики могут получить это обновление.

Для реактивного отображения используйте адаптер вашего фреймворка. [React](/packages/sdk-react) · [Vue](/packages/sdk-vue) · [Svelte](/packages/sdk-svelte) · [Solid](/packages/sdk-solid)
