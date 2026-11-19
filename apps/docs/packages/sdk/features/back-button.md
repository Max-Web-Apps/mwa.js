# Кнопка «Назад»

Проверьте поддержку `BackButton.show` и `BackButton.hide` до изменения видимости. Для регистрации обработчика требуются `BackButton.onClick` и `BackButton.offClick`.

## Показ и обработка

```ts
import { backButton, supports } from '@mwa.js/sdk';

export function enableBack(navigateBack: () => void) {
  if (
    !supports('BackButton.show') || !supports('BackButton.hide')
    || !supports('BackButton.onClick') || !supports('BackButton.offClick')
  ) return;

  const offClick = backButton.onClick(navigateBack);
  backButton.show();
  return () => {
    offClick();
    backButton.hide();
  };
}
```

Вызовите возвращённую функцию при уходе с экрана, пока сессия SDK активна. Очистка сессии также снимает обработчик клика.

## Состояние

`backButton.isVisible()` отражает исходную видимость и обновления от `backButton.show()` и `backButton.hide()`. Подписка `backButton.isVisible.subscribe(...)` позволяет синхронизировать интерфейс. [Состояние и подписки](/packages/sdk/state)
