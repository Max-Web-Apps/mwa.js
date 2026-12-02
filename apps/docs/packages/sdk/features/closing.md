# Подтверждение закрытия

MAX может запросить подтверждение закрытия мини-приложения. Включайте его, когда пользователь ещё не сохранил изменения.

После `init()` проверьте `closingBehavior.isSupported()` и вызовите `closingBehavior.mount()`. `closingBehavior.isMounted()` сообщает, смонтирован ли компонент.

```ts
import { closingBehavior } from '@mwa.js/sdk';

export function trackUnsavedChanges() {
  if (!closingBehavior.isSupported()) return;

  closingBehavior.mount();

  return {
    setDirty(dirty: boolean) {
      if (dirty) closingBehavior.enableConfirmation();
      else closingBehavior.disableConfirmation();
    },
    dispose() {
      closingBehavior.disableConfirmation();
      closingBehavior.unmount();
    },
  };
}
```

`enableConfirmation()` и `disableConfirmation()` отправляют команды без возвращаемого результата. `closingBehavior.isConfirmationEnabled()` возвращает текущий снимок, а `closingBehavior.isConfirmationEnabled.subscribe(...)` отслеживает его изменения. После сохранения вызовите `disableConfirmation()`, а при уходе с экрана — `unmount()`. [Состояние и подписки](/packages/sdk/state)
