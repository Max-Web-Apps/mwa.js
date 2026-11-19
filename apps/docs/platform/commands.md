# Команды клиента

Публичные методы преобразуются в сообщения транспорта. Аргументы и результаты описаны в [справочнике методов](/packages/bridge/methods) и [менеджеров](/packages/bridge/managers).

| Метод | Команда | Поля |
| --- | --- | --- |
| BackButton.show/hide | WebAppSetupBackButton | isVisible |
| getViewportSize | WebAppGetViewportSize | requestId |
| requestContact | WebAppRequestPhone | requestId |
| enableClosingConfirmation / disableClosingConfirmation | WebAppSetupClosingBehavior | needConfirmation |
| openLink | WebAppOpenLink | url |
| openMaxLink | WebAppOpenMaxLink | url |
| downloadFile | WebAppDownloadFile | url, file_name |
| shareContent | WebAppShare | text, link |
| shareMaxContent | WebAppMaxShare | text/link или chatId/messageId |
| openCodeReader | WebAppOpenCodeReader | fileSelect |
| getLaunchContext | WebAppGetLaunchContext | requestId |
| requestScreenMaxBrightness / restoreScreenBrightness | WebAppChangeScreenBrightness | maxBrightness |
| ScreenCapture | WebAppSetupScreenCaptureBehavior | isScreenCaptureEnabled |

Запросы хранилищ используют префиксы `WebAppDeviceStorage` и `WebAppSecureStorage` с окончаниями `SaveKey`, `GetKey`, `Clear`. Удаление отправляет `value: null`. Методы хранилищ и менеджеров получают `queryId` из параметров запуска.

Поля и имена сверены с реализацией MAX 18 ноября 2026 года. [Транспорт](/platform/transport)
