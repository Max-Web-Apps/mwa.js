# Ссылки и загрузка файлов

## Ссылки

`openLink(url)` открывает URL во внешнем браузере. `openMaxLink(url)` открывает диплинк MAX внутри клиента, а другие URL передаёт браузеру. Вызывайте их из обработчика клика. [Правила MAX Bridge](https://dev.max.ru/docs/webapps/bridge)

```ts
import { openLink, openMaxLink } from '@mwa.js/sdk';

export function openHelp() {
  if (openLink.isSupported()) openLink('https://example.com/help');
}

export function openBot() {
  if (openMaxLink.isSupported()) openMaxLink('https://max.ru/MyShopBot?startapp=help');
}
```

## Загрузка

`downloadFile(url, fileName)` принимает прямую HTTPS-ссылку и имя файла. Результат содержит `status` со значением `downloading` или `cancelled`. Вызывайте метод при клике пользователя. SDK проверяет поддержку на iOS, Android и desktop при наличии функции Bridge.

```ts
import { downloadFile } from '@mwa.js/sdk';

export async function downloadReport() {
  if (!downloadFile.isSupported()) return;
  try {
    const result = await downloadFile('https://example.com/report.pdf', 'report.pdf');
    return result.status;
  } catch (error) {
    console.error('Не удалось запустить загрузку', error);
  }
}
```
