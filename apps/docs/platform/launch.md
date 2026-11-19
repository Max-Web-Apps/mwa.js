# Параметры запуска и диплинки

## Данные клиента

В клиентском SDK `launchParams()` возвращает контекст активной инициализации. Низкоуровневый Bridge читает его через `retrieveLaunchParams()`. [Инициализация SDK](/packages/sdk/initialization) · [Справочник Bridge](/packages/bridge/)

| Свойство | Назначение |
| --- | --- |
| `initData` | Исходная строка для передачи на сервер и проверки подписи |
| `initDataUnsafe` | Разобранные данные для отображения, например `user.first_name` |
| `platform` | `android`, `ios`, `desktop` или `web`, если значение доступно |
| `version` | Версия клиента MAX, если значение доступно |
| `deviceName` | Описание устройства, если значение доступно |

Если приложению уже передан полный URL запуска, `extractInitData(url)` извлекает исходную строку из `WebAppData` во фрагменте. Типизированный объект `initDataUnsafe` предназначен для интерфейса. Решения о входе и правах доступа опираются на [серверную проверку](/packages/init-data/validation).

## Диплинк бота

```text
https://max.ru/MyShopBot?startapp=promo_summer
```

Значение `promo_summer` можно прочитать через `launchParams()?.initDataUnsafe?.start_param`. MAX допускает до 512 латинских букв, цифр, символов `_` и `-`. Если параметр влияет на серверную операцию, берите `start_param` из результата проверки подписи. [Диплинки MAX](https://dev.max.ru/docs/webapps/introduction/)
