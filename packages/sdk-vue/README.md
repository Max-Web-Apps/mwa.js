# @mwa.js/sdk-vue

Адаптер SDK для Vue. `useComputed` возвращает реактивный readonly ref и очищает подписку при завершении области эффектов.

При SSR возвращается снимок без подписки на источник.

```sh
npm install @mwa.js/sdk-vue @mwa.js/sdk vue
```

```vue
<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { init, initData, isMWA, useComputed } from '@mwa.js/sdk-vue';

const profile = useComputed(initData.unsafe);
let cleanup: (() => void) | undefined;

onMounted(() => {
  if (!isMWA()) return;

  cleanup = init();
  initData.restore();
});

onUnmounted(() => cleanup?.());
</script>

<template>
  <p>{{ profile?.user?.first_name ?? 'Гость' }}</p>
</template>
```

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk-vue.html) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk-vue/LICENSE)
