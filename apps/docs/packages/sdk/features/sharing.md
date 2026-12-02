# Шеринг

## Внешние приложения

`shareContent({ text, link })` открывает нативное меню шеринга на Android и iOS. Передайте текст, ссылку или оба поля.

## Диалоги и группы MAX

`shareMaxContent({ text, link })` открывает выбор чата внутри MAX. Чтобы переслать сообщение бота, передайте `{ mid, chatType }`. Поле `chatType` принимает `DIALOG` или `CHAT`. [Шеринг контента в MAX](https://dev.max.ru/docs/webapps/bridge)

```ts
import { shareContent, shareMaxContent } from '@mwa.js/sdk';

export async function shareLink(inMax: boolean) {
  const payload = { text: 'Открыть мини-приложение', link: 'https://max.ru/MyShopBot?startapp=share' };
  try {
    if (inMax && shareMaxContent.isSupported()) {
      return (await shareMaxContent(payload)).status;
    }
    if (!inMax && shareContent.isSupported()) {
      return (await shareContent(payload)).status;
    }
  } catch (error) {
    console.error('Не удалось открыть меню шеринга', error);
  }
}
```

Успешный вызов возвращает `status: 'shared' | 'cancelled'`. Обрабатывайте `cancelled` как результат выбора пользователя.
