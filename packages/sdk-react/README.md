# @mwa.js/sdk-react

Адаптер SDK для React. Хук `useComputed` подписывает компонент на снимок SDK через `useSyncExternalStore`.

```sh
npm install @mwa.js/sdk-react @mwa.js/sdk react
```

```tsx
import { useEffect } from 'react';
import { backButton, init, isMMA, useComputed } from '@mwa.js/sdk-react';

export function App() {
  const visible = useComputed(backButton.isVisible);

  useEffect(() => {
    if (isMMA()) return init();
  }, []);

  return <p>{visible ? 'Кнопка «Назад» видна' : 'Кнопка «Назад» скрыта'}</p>;
}
```

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk-react.html) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk-react/LICENSE)
