# Кнопка «Назад»

После `init()` проверьте `backButton.isSupported()` и вызовите `backButton.mount()`. `backButton.isMounted()` сообщает, смонтирован ли компонент.

## Показ и обработка

```ts
import { backButton } from '@mwa.js/sdk';

export function enableBack(navigateBack: () => void) {
  if (!backButton.isSupported()) return;

  backButton.mount();
  const offClick = backButton.onClick(navigateBack);
  backButton.show();

  return () => {
    offClick();
    backButton.hide();
    backButton.unmount();
  };
}
```

`onClick(callback)` возвращает функцию отписки. Вызовите очистку примера при уходе с экрана, пока сессия SDK активна. Очистка сессии также снимает обработчик клика.

## Состояние

`backButton.isVisible()` отражает исходную видимость и обновления от `backButton.show()` и `backButton.hide()`. Подписка `backButton.isVisible.subscribe(...)` позволяет синхронизировать интерфейс. [Состояние и подписки](/packages/sdk/state)
