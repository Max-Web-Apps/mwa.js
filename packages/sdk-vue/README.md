# @mwa.js/sdk-vue

Адаптер SDK для Vue. `useComputed` возвращает реактивный readonly ref и очищает подписку при завершении области эффектов.

```sh
npm install @mwa.js/sdk-vue @mwa.js/sdk vue
```

```vue
<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { backButton, init, isMWA, useComputed } from '@mwa.js/sdk-vue';

const visible = useComputed(backButton.isVisible);
let dispose: (() => void) | undefined;

onMounted(() => {
  if (isMWA()) dispose = init();
});

onUnmounted(() => dispose?.());
</script>

<template>
  <p>{{ visible ? 'Кнопка «Назад» видна' : 'Кнопка «Назад» скрыта' }}</p>
</template>
```

SDK использует собственный Bridge. Откройте приложение по HTTPS через бота MAX.

[Документация](https://max-web-apps.github.io/mwa.js/packages/sdk-vue.html) · [Лицензия MIT](https://github.com/Max-Web-Apps/mwa.js/blob/main/packages/sdk-vue/LICENSE)
