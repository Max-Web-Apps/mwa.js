# @mwa.js/sdk-react

Установите адаптер в приложении с react.

```sh
npm install @mwa.js/sdk-react @mwa.js/sdk
```

`useComputed(source, getServerSnapshot?)` возвращает текущий снимок SDK и запускает рендер при его изменении. Хук использует `useSyncExternalStore`, который снимает подписку при размонтировании.

## Пример React

Поместите инициализацию в корневой клиентский компонент. Его эффект возвращает функцию очистки SDK. Элементы, которые только читают состояние, могут вызывать `useComputed` без собственной инициализации.

```tsx
import { useEffect } from 'react';
import { init, initData, isMMA, useComputed } from '@mwa.js/sdk-react';

export function App() {
  const profile = useComputed(initData.unsafe);

  useEffect(() => {
    if (!isMMA()) return;

    const dispose = init();
    initData.restore();
    return dispose;
  }, []);

  return <p>{profile?.user?.first_name ?? 'Гость'}</p>;
}
```

## Гидратация

По умолчанию хук читает серверный снимок из `source()`. Если приложению нужен другой исходный снимок, передайте вторым аргументом функцию, возвращающую то же значение на сервере и при начальной клиентской гидратации. [Инициализация SDK](/packages/sdk/initialization) · [Состояние и подписки](/packages/sdk/state)
