# Устройства и разрешения

Вызывайте эти команды через [`request`](/packages/bridge/methods#request). Доступность зависит от платформы, состояния устройства и разрешений пользователя. Поля приведены для обмена с клиентом MAX; служебный `requestId` добавляет Bridge.

Кнопка «Назад» и хранилища описаны в [справочнике команд](/platform/commands). В клиентском SDK для них доступны [компонент кнопки](/packages/sdk/features/back-button) и [функции хранилищ](/packages/sdk/features/storage).

## Яркость и захват экрана {#screen}

| Команда | Поля запроса | Результат |
| --- | --- | --- |
| `WebAppChangeScreenBrightness` | `maxBrightness: boolean` | `{ maxBrightness: boolean }` |
| `WebAppSetupScreenCaptureBehavior` | `isScreenCaptureEnabled: boolean` | `{ isScreenCaptureEnabled: boolean }` |

```ts
import { request } from '@mwa.js/bridge';

export function preventScreenCapture() {
  return request('WebAppSetupScreenCaptureBehavior', { isScreenCaptureEnabled: false });
}
```

## Биометрия

Биометрия доступна на Android и iOS. Сначала запросите `WebAppBiometryGetInfo`: ответ содержит признаки доступности, типы биометрии, состояние разрешения, наличие сохранённого токена и идентификатор устройства.

| Команда | Поля запроса | Результат |
| --- | --- | --- |
| `WebAppBiometryGetInfo` | — | Состояние биометрии |
| `WebAppBiometryRequestAccess` | `reason?` | Обновлённое состояние биометрии |
| `WebAppBiometryRequestAuth` | `reason?` | `{ status: 'authorized', token }` |
| `WebAppBiometryUpdateToken` | `token?`, `reason?` | `status: 'updated'` или `'removed'` |
| `WebAppBiometryOpenSettings` | — | `{ status: 'opened' }` |

## Камера и микрофон

Команды разрешений доступны на Android и в веб-клиенте. Запросы `WebAppPermissionsGetInfo` и `WebAppPermissionsRequestAccess` возвращают отдельное состояние для `camera` и `mic`, включая наличие устройства и выдачу прав на уровне системы и приложения. В запрос доступа передайте массив `permissions`, например `[{ camera: true }]`, и при необходимости `reason`. Для перехода к настройкам есть `WebAppPermissionsOpenMaxSettings` и `WebAppPermissionsOpenSystemSettings`.

## Тактильный отклик

Команды доступны на Android и iOS. Поле `disableVibrationFallback` позволяет отключить обычную вибрацию как запасной вариант.

| Команда | Поля запроса |
| --- | --- |
| `WebAppHapticFeedbackImpact` | `impactStyle`: `light`, `medium`, `heavy`, `rigid` или `soft`; `disableVibrationFallback?` |
| `WebAppHapticFeedbackNotification` | `notificationType`: `error`, `success` или `warning`; `disableVibrationFallback?` |
| `WebAppHapticFeedbackSelectionChange` | `disableVibrationFallback?` |

## NFC

Команды NFC доступны на Android. `WebAppNfcGetInfo` сообщает, доступен ли и включён ли NFC. `WebAppNfcOpenSystemSettings` открывает настройки. `WebAppNfcEmulateNfcTag` с полем `nfctag` запускает передачу данных метки со статусом `scanned`, без поля — останавливает передачу со статусом `stopped`.

Условия выдачи прав и доступность функций описаны в [официальном справочнике MAX Bridge](https://dev.max.ru/docs/webapps/bridge).
