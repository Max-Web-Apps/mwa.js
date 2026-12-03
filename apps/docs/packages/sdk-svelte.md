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
  import { init, initData, isMWA, useComputed } from '@mwa.js/sdk-svelte';

  const profile = useComputed(initData.unsafe);

  onMount(() => {
    if (!isMWA()) return;

    const cleanup = init();
    initData.restore();
    return cleanup;
  });
</script>

<p>{$profile?.user?.first_name ?? 'Гость'}</p>
```

Синтаксис `$profile` управляет подпиской компонента автоматически. При использовании `profile.subscribe(...)` вне компонента вызовите возвращённую функцию отписки самостоятельно. [Состояние и подписки](/packages/sdk/state)
