# Параметры запуска и диплинки

## Данные клиента

После `init()` вызовите `initData.restore()`. Метаданные клиента доступны через `launchParams()`. Bridge читает параметры запуска через `retrieveLaunchParams()`. [Инициализация SDK](/packages/sdk/initialization) · [Справочник Bridge](/packages/bridge/)

| Вызов SDK | Назначение |
| --- | --- |
| `initData.raw()` | Исходная строка для передачи на сервер и проверки подписи |
| `initData.unsafe()` | Разобранные данные для отображения, например `user.first_name` |
| `launchParams()?.platform` | `android`, `ios`, `desktop` или `web`, если значение доступно |
| `launchParams()?.version` | Версия клиента MAX, если значение доступно |
| `launchParams()?.deviceName` | Описание устройства, если значение доступно |

Если приложению уже передан полный URL запуска, `extractInitData(url)` из `@mwa.js/init-data` извлекает исходную строку из `WebAppData` во фрагменте. Данные из `initData.unsafe()` предназначены для интерфейса. Решения о входе и правах доступа опираются на [серверную проверку](/packages/init-data/validation).

## Диплинк бота

```text
https://max.ru/MyShopBot?startapp=promo_summer
```

Значение `promo_summer` можно прочитать через `initData.unsafe()?.start_param`. MAX допускает до 512 латинских букв, цифр, символов `_` и `-`. Если параметр влияет на серверную операцию, берите `start_param` из результата проверки подписи. [Диплинки MAX](https://dev.max.ru/docs/webapps/introduction/)
