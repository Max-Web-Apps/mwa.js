# @mwa.js/sdk

Клиентский SDK для мини-приложений MAX. Инициализация, реактивное состояние и методы клиента.

```sh
npm install @mwa.js/sdk
```

```ts
import { backButton, init, isMMA, supports } from '@mwa.js/sdk';

export function mount(status: HTMLElement) {
  if (!isMMA()) return;

  const dispose = init();
  const render = (visible: boolean) => {
    status.textContent = visible ? 'Кнопка «Назад» видна' : 'Кнопка скрыта';
  };

  render(backButton.isVisible());
  const unsubscribe = backButton.isVisible.subscribe(render);
  if (supports('BackButton.show')) backButton.show();

  // Вызовите при размонтировании приложения.
  return () => {
    unsubscribe();
    dispose();
  };
}
```

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk/) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk/LICENSE)
