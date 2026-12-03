# @mwa.js/sdk

Клиентский SDK для мини-приложений MAX. Инициализация, реактивное состояние и методы клиента.

```sh
npm install @mwa.js/sdk
```

```ts
import { backButton, init, initData, isMWA } from '@mwa.js/sdk';

export function mount(status: HTMLElement, navigateBack: () => void) {
  if (!isMWA()) return;

  const dispose = init();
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
    dispose();
  };
}
```

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

Для отображения профиля используйте `initData.unsafe()`, а для авторизации отправляйте `initData.raw()` на сервер без повторной сериализации.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk/) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk/LICENSE)
