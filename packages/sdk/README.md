# @mwa.js/sdk

Клиентский SDK для мини-приложений MAX. Инициализация, реактивное состояние и методы клиента.

```sh
npm install @mwa.js/sdk
```

В клиентской точке входа мини-приложения вызовите `init()`.

```ts
import { init } from '@mwa.js/sdk';

init();
```

## Инициализация при монтировании

Если SDK инициализируется при монтировании компонента, сохраните возвращённую функцию `cleanup` и вызовите её при размонтировании. В примере `mount()` выполняет инициализацию сам.

```ts
import { backButton, init, initData, isMWA } from '@mwa.js/sdk';

export function mount(status: HTMLElement, navigateBack: () => void) {
  if (!isMWA()) return;

  const cleanup = init();
  initData.restore();
  const render = (visible: boolean) => {
    status.textContent = visible ? 'Кнопка «Назад» видна' : 'Кнопка скрыта';
  };

  render(backButton.isVisible());
  const unsubscribe = backButton.isVisible.subscribe(render);
  if (backButton.isSupported()) {
    backButton.mount();
    backButton.onClick(navigateBack);
    backButton.show();
  }

  // Вызовите при размонтировании приложения.
  return () => {
    unsubscribe();
    if (backButton.isMounted()) backButton.hide();
    cleanup();
  };
}
```

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

Для отображения профиля используйте `initData.unsafe()`: `user.id` и `chat.id` — точные десятичные строки. Для авторизации отправляйте только `initData.raw()` на сервер без повторной сериализации.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk/) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk/LICENSE)
