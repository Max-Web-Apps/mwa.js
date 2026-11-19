# Сканирование QR-кода

`openCodeReader(fileSelect?)` открывает клиентский сканер. По умолчанию разрешён также выбор изображения из галереи. Передайте `false`, чтобы оставить только камеру. При успешном считывании Bridge возвращает объект `{ value: string }`. [Сканирование QR-кодов в MAX](https://dev.max.ru/docs/webapps/bridge)

```ts
import { openCodeReader, supports } from '@mwa.js/sdk';

export async function readQr() {
  if (!supports('openCodeReader')) return;
  try {
    const { value } = await openCodeReader(false);
    return value;
  } catch (error) {
    console.error('Сканирование завершилось без результата', error);
  }
}
```
