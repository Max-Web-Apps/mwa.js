# @mwa.js/sdk-svelte

Установите адаптер в приложении с svelte.

```sh
npm install @mwa.js/sdk-svelte @mwa.js/sdk
```

`useComputed(source)` создаёт обычный Svelte readable store. Адаптер подписывается на SDK при появлении первого подписчика и снимает подписку при уходе последнего. При новой подписке store читает актуальный снимок.

## Пример Svelte

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { backButton, init, isMMA, useComputed } from '@mwa.js/sdk-svelte';

  const visible = useComputed(backButton.isVisible);

  onMount(() => {
    if (isMMA()) return init();
  });
</script>

<p>{$visible ? 'Кнопка «Назад» видна' : 'Кнопка «Назад» скрыта'}</p>
```

Синтаксис `$visible` управляет подпиской компонента автоматически. При использовании `visible.subscribe(...)` вне компонента вызовите возвращённую функцию отписки самостоятельно. [Состояние и подписки](/packages/sdk/state)
