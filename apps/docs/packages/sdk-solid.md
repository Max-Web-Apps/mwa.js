# @mwa.js/sdk-solid

Установите адаптер в приложении с solid-js.

```sh
npm install @mwa.js/sdk-solid @mwa.js/sdk
```

`useComputed(source)` возвращает Solid accessor. Чтение значения через `accessor()` внутри реактивного контекста отслеживает изменения. Вызовите `useComputed` внутри компонента или реактивного root. Подписка снимается при очистке этого owner.

## Пример Solid

```tsx
import { onCleanup, onMount } from 'solid-js';
import { init, initData, isMMA, useComputed } from '@mwa.js/sdk-solid';

export function App() {
  const profile = useComputed(initData.unsafe);

  onMount(() => {
    if (!isMMA()) return;

    const dispose = init();
    onCleanup(dispose);
    initData.restore();
  });

  return <p>{profile()?.user?.first_name ?? 'Гость'}</p>;
}
```

Адаптер очищает свою подписку, а `onCleanup(dispose)` регистрирует отдельную очистку сессии SDK. Дочерние компоненты могут читать реактивное состояние без повторной инициализации. [Инициализация SDK](/packages/sdk/initialization)
