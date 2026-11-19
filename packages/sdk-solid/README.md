# @mwa.js/sdk-solid

Адаптер SDK для Solid. `useComputed` возвращает accessor и очищает подписку вместе с реактивной областью Solid.

```sh
npm install @mwa.js/sdk-solid @mwa.js/sdk solid-js
```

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

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk-solid.html) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk-solid/LICENSE)
