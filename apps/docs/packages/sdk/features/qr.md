# Сканирование QR-кода

`qrScanner.open(fileSelect?)` открывает клиентский сканер. По умолчанию разрешён также выбор изображения из галереи. Передайте `false`, чтобы оставить только камеру. При успешном считывании Promise возвращает `{ value: string }`. [Сканирование QR-кодов в MAX](https://dev.max.ru/docs/webapps/bridge)

```ts
import { qrScanner } from '@mwa.js/sdk';

export async function readQr() {
  if (!qrScanner.isSupported()) return;
  try {
    const { value } = await qrScanner.open(false);
    return value;
  } catch (error) {
    console.error('Сканирование завершилось без результата', error);
  }
}
```

`qrScanner.safeOpen(fileSelect?)` возвращает `Result`: значение доступно в `result.data.value` при `result.ok === true`, а код ожидаемого отказа MAX или таймаута `*.request_timeout` — в `result.error.error.code` при `result.ok === false`. Ошибки отправки и SDK отклоняют Promise.
