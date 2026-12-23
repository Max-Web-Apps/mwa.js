# @mwa.js/sdk-svelte

Адаптер SDK для Svelte. `useComputed` возвращает readable store. В компоненте подписку обслуживает синтаксис `$profile`.

```sh
npm install @mwa.js/sdk-svelte @mwa.js/sdk svelte
```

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

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk-svelte.html) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk-svelte/LICENSE)
