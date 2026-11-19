# @mwa.js/sdk-svelte

Адаптер SDK для Svelte. `useComputed` возвращает readable store. В компоненте подписку обслуживает синтаксис `$visible`.

```sh
npm install @mwa.js/sdk-svelte @mwa.js/sdk svelte
```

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

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk-svelte.html) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk-svelte/LICENSE)
