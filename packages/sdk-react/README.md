# @mwa.js/sdk-react

Адаптер SDK для React. Хук `useComputed` подписывает компонент на снимок SDK через `useSyncExternalStore`.

```sh
npm install @mwa.js/sdk-react @mwa.js/sdk react
```

```tsx
import { useEffect } from 'react';
import { init, initData, isMWA, useComputed } from '@mwa.js/sdk-react';

export function App() {
  const profile = useComputed(initData.unsafe);

  useEffect(() => {
    if (!isMWA()) return;

    const cleanup = init();
    initData.restore();
    return cleanup;
  }, []);

  return <p>{profile?.user?.first_name ?? 'Гость'}</p>;
}
```

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk-react.html) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk-react/LICENSE)
