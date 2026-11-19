# @mwa.js/sdk-solid

Установите адаптер в приложении с solid-js.

```sh
npm install @mwa.js/sdk-solid @mwa.js/sdk
```

`useComputed(source)` возвращает Solid accessor. Чтение значения через `accessor()` внутри реактивного контекста отслеживает изменения. Вызовите `useComputed` внутри компонента или реактивного root. Подписка снимается при очистке этого owner.

## Пример Solid

```tsx
import { onCleanup, onMount } from 'solid-js';
import { backButton, init, isMMA, useComputed } from '@mwa.js/sdk-solid';

export function App() {
  const visible = useComputed(backButton.isVisible);

  onMount(() => {
    if (isMMA()) onCleanup(init());
  });

  return <p>{visible() ? 'Кнопка «Назад» видна' : 'Кнопка «Назад» скрыта'}</p>;
}
```

Адаптер очищает свою подписку, а `onCleanup(init())` регистрирует отдельную очистку сессии SDK. Дочерние компоненты могут читать реактивное состояние без повторной инициализации. [Инициализация SDK](/packages/sdk/initialization)
