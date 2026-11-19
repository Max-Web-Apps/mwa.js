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
import { backButton, init, isMMA, useComputed } from '@mwa.js/sdk-vue';

const visible = useComputed(backButton.isVisible);
let dispose: (() => void) | undefined;

onMounted(() => {
  if (isMMA()) dispose = init();
});

onUnmounted(() => dispose?.());
</script>

<template>
  <p>{{ visible ? 'Кнопка «Назад» видна' : 'Кнопка «Назад» скрыта' }}</p>
</template>
```

В скрипте значение доступно как `visible.value`, а шаблон разворачивает ref автоматически. Если SDK инициализирует родитель, дочернему компоненту достаточно вызвать `useComputed`. [Инициализация SDK](/packages/sdk/initialization)
