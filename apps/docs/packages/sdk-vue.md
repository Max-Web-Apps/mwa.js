# @mwa.js/sdk-vue

Установите адаптер в приложении с vue.

```sh
npm install @mwa.js/sdk-vue @mwa.js/sdk
```

`useComputed(source)` возвращает readonly ref. Его значение обновляется при изменении снимка SDK. Вызывайте функцию в `setup()` или активном `effectScope`. Когда область эффектов завершится, адаптер снимет подписку.

## Пример Vue

```vue
<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { init, initData, isMMA, useComputed } from '@mwa.js/sdk-vue';

const profile = useComputed(initData.unsafe);
let dispose: (() => void) | undefined;

onMounted(() => {
  if (!isMMA()) return;

  dispose = init();
  initData.restore();
});

onUnmounted(() => dispose?.());
</script>

<template>
  <p>{{ profile?.user?.first_name ?? 'Гость' }}</p>
</template>
```

В скрипте значение доступно как `profile.value`, а шаблон разворачивает ref автоматически. Если SDK инициализирует родитель, дочернему компоненту достаточно вызвать `useComputed`. [Инициализация SDK](/packages/sdk/initialization)
