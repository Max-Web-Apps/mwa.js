# Команды клиента

Bridge отправляет сообщения с нативными именами команд MAX. Команды без ожидаемого ответа отправляются через `postEvent`. Для остальных используйте `request`: Bridge добавляет `requestId` и сопоставляет по нему ответ. Поля в таблице относятся к протоколу клиента.

| Команда | Вызов Bridge | Поля | Вызов SDK |
| --- | --- | --- | --- |
| `WebAppSetupBackButton` | `postEvent` | `isVisible` | `backButton.show()`, `backButton.hide()` |
| `WebAppGetViewportSize` | `request` | — | `viewport.mount()`, `viewport.refresh()` |
| `WebAppRequestPhone` | `request` | — | `requestContact()`, `safeRequestContact()` |
| `WebAppSetupClosingBehavior` | `postEvent` | `needConfirmation` | `closingBehavior.enableConfirmation()`, `closingBehavior.disableConfirmation()` |
| `WebAppOpenLink` | `postEvent` | `url` | `openLink()` |
| `WebAppOpenMaxLink` | `postEvent` | `url` | `openMaxLink()` |
| `WebAppDownloadFile` | `request` | `url`, `file_name` | `downloadFile()` |
| `WebAppShare` | `request` | `text`, `link` | `shareContent()` |
| `WebAppMaxShare` | `request` | `text` и/или `link`, либо `chatId` и `messageId` как десятичные строки | `shareMaxContent()` |
| `WebAppOpenCodeReader` | `request` | `fileSelect` | `qrScanner.open()`, `qrScanner.safeOpen()` |
| `WebAppGetLaunchContext` | `request` | — | — |

## Хранилища

Запросы к `deviceStorage` и `secureStorage` используют отдельные команды:

| Операция SDK | Хранилище устройства | Защищённое хранилище | Поля |
| --- | --- | --- | --- |
| `setItem()` | `WebAppDeviceStorageSaveKey` | `WebAppSecureStorageSaveKey` | `key`, `value` |
| `getItem()` | `WebAppDeviceStorageGetKey` | `WebAppSecureStorageGetKey` | `key` |
| `removeItem()` | `WebAppDeviceStorageSaveKey` | `WebAppSecureStorageSaveKey` | `key`, `value: null` |
| `clear()` | `WebAppDeviceStorageClear` | `WebAppSecureStorageClear` | — |

Для хранилищ, биометрии, разрешений, тактильного отклика и NFC Bridge также подставляет `queryId` из `query_id` данных запуска.

[Команды устройств и разрешений](/packages/bridge/managers) · [Транспорт](/platform/transport)
