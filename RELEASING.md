# Выпуск mwa.js

Workflow [publish-npm.yml](.github/workflows/publish-npm.yml) работает в `Max-Web-Apps/mwa.js` по событию публикации GitHub Release. Используйте Node.js 24 и версию pnpm из `package.json`. Все семь пакетов выпускаются вместе.

## Подготовка первого выпуска

1. Подтвердите право публиковать под scope `@mwa.js` на npm. Для настройки нового пакета войдите интерактивно с помощью `npm login` и используйте npm CLI версии 11.15.0 или новее.
2. Соберите и проверьте архивы из корня репозитория.

   ```sh
   pnpm install --frozen-lockfile
   pnpm check
   pnpm release:pack
   pnpm release:smoke
   ```

3. Выполните `node scripts/release.mjs bootstrap`. Для каждого нового имени отправьте соответствующий архив командой `npm stage publish ./artifacts/npm/bootstrap/<имя-архива>.tgz --access public --tag bootstrap`. npm создаёт запись пакета с версией `0.0.0-stage`. Оставьте архив `0.0.0-bootstrap.0` без утверждения. Его версия отличается от `0.1.0`, которую опубликует workflow. [Staged publishing](https://docs.npmjs.com/staged-publishing/)
4. В настройках каждого из семи пакетов добавьте GitHub Actions как Trusted Publisher. Укажите организацию `Max-Web-Apps`, репозиторий `mwa.js`, workflow `publish-npm.yml`, пустое поле Environment и разрешение `npm publish`. Новую привязку нужно использовать в течение двух дней. GitHub workflow получает учётные данные через OIDC и не требует секрета npm. [Trusted publishing](https://docs.npmjs.com/trusted-publishers/)

## Выпуск версии

1. Убедитесь, что версии в семи манифестах одинаковы, lockfile актуален и изменения вошли в `main`. Начальная версия — `0.1.0`.
2. Владелец создаёт и публикует GitHub Release с тегом `v0.1.0` на соответствующем коммите. Для следующих выпусков тегом служит `v<версия>`. Отметьте предварительный выпуск как prerelease, например `v0.2.0-beta.1`. Стабильная версия получает npm-тег `latest`, предварительная — `next`.
3. Проверьте лог workflow и версии в npm с помощью `npm view @mwa.js/sdk dist-tags`. При прерванной публикации перезапустите тот же job. Уже загруженные версии пропускаются при совпадении содержимого. При другом содержимом разберите конфликт или подготовьте новую версию.

## GitHub Pages и первое развёртывание демо

В обоих репозиториях выберите **Settings → Pages → Source → GitHub Actions**. После публикации `@mwa.js/sdk@0.1.0` создайте в репозитории `Max-Web-Apps/max-web-app-example` файл `package-lock.json` командой `npm install --package-lock-only`. Проверьте `npm ci` и сохраните lockfile в `main`. Затем запустите workflow Pages вручную либо отправьте изменения в `main`.

[Сайт документации](https://max-web-apps.github.io/mwa.js/) · [Демо с имитацией MAX](https://max-web-apps.github.io/max-web-app-example/?mock=1)
