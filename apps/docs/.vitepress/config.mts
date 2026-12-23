import { defineConfig, type DefaultTheme } from 'vitepress';

const packageRoot = '/packages/';
const sdkRoot = packageRoot + 'sdk/';
const featuresRoot = sdkRoot + 'features/';

const features: DefaultTheme.SidebarItem[] = ([
  ['Кнопка «Назад»', 'back-button'],
  ['Область просмотра', 'viewport'],
  ['Подтверждение закрытия', 'closing'],
  ['Ссылки и загрузка файлов', 'links'],
  ['Запрос контакта', 'contact'],
  ['Сканирование QR-кода', 'qr'],
  ['Шеринг', 'sharing'],
  ['Хранилища', 'storage'],
] as const).map(([text, page]) => ({ text, link: featuresRoot + page }));

export default defineConfig({
  lang: 'ru-RU',
  title: 'mwa.js',
  base: '/mwa.js/',
  description: 'Руководства и справочник TypeScript SDK для мини-приложений MAX',
  ignoreDeadLinks: false,
  head: [['link', { rel: 'icon', href: 'data:,' }]],
  markdown: { codeCopyButtonTitle: 'Копировать код' },
  themeConfig: {
    socialLinks: [{ icon: 'github', link: 'https://github.com/Max-Web-Apps/mwa.js' }],
    nav: [
      { text: 'Главная', link: '/' },
      { text: 'Платформа', link: '/platform/', activeMatch: '^/platform/' },
      { text: 'Пакеты', link: packageRoot, activeMatch: '^/packages/' },
      { text: 'Демо', link: 'https://max-web-apps.github.io/max-web-app-example/?mock=1' },
    ],
    sidebar: {
      '/platform/': [
        {
          text: 'Платформа',
          items: [
            { text: 'Обзор', link: '/platform/' },
            { text: 'Транспорт MAX', link: '/platform/transport' },
            { text: 'Команды клиента', link: '/platform/commands' },
            { text: 'События клиента', link: '/platform/events' },
            { text: 'Быстрый старт', link: '/platform/getting-started' },
            { text: 'Параметры запуска и диплинки', link: '/platform/launch' },
            { text: 'Локальная разработка и запуск в MAX', link: '/platform/development' },
            { text: 'Авторизация пользователя', link: '/platform/authorization' },
          ],
        },
      ],
      '/packages/': [
        { text: 'Все пакеты', link: packageRoot },
        { text: 'Миграция с v1 на v2', link: packageRoot + 'migration-v2' },
        {
          text: '@mwa.js/sdk',
          link: sdkRoot,
          items: [
            { text: 'Инициализация', link: sdkRoot + 'initialization' },
            { text: 'Состояние и подписки', link: sdkRoot + 'state' },
            { text: 'Возможности', collapsed: false, items: features },
          ],
        },
        {
          text: '@mwa.js/bridge',
          link: packageRoot + 'bridge/',
          items: [
            { text: 'Команды, запросы и подписки', link: packageRoot + 'bridge/methods' },
            { text: 'Устройства и разрешения', link: packageRoot + 'bridge/managers' },
          ],
        },
        {
          text: '@mwa.js/init-data',
          link: packageRoot + 'init-data/',
          items: [
            { text: 'Извлечение и парсинг', link: packageRoot + 'init-data/parsing' },
            { text: 'Проверка подписи', link: packageRoot + 'init-data/validation' },
            { text: 'Ошибки и настройки', link: packageRoot + 'init-data/errors' },
          ],
        },
        {
          text: 'Адаптеры',
          items: [
            { text: 'React', link: packageRoot + 'sdk-react' },
            { text: 'Vue', link: packageRoot + 'sdk-vue' },
            { text: 'Svelte', link: packageRoot + 'sdk-svelte' },
            { text: 'Solid', link: packageRoot + 'sdk-solid' },
          ],
        },
      ],
    },
    outline: { label: 'На этой странице', level: [2, 3] },
    sidebarMenuLabel: 'Разделы',
    returnToTopLabel: 'Наверх',
    darkModeSwitchLabel: 'Тема оформления',
    lightModeSwitchTitle: 'Переключить на светлую тему',
    darkModeSwitchTitle: 'Переключить на тёмную тему',
    langMenuLabel: 'Язык',
    skipToContentLabel: 'Перейти к содержимому',
    docFooter: { prev: 'Предыдущая страница', next: 'Следующая страница' },
    notFound: {
      title: 'Страница не найдена',
      quote: 'Проверьте адрес или воспользуйтесь поиском по документации.',
      linkLabel: 'На главную',
      linkText: 'На главную',
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Поиск', buttonAriaLabel: 'Поиск по документации' },
          modal: {
            displayDetails: 'Показать подробности',
            resetButtonTitle: 'Сбросить поиск',
            backButtonTitle: 'Закрыть поиск',
            noResultsText: 'Ничего не найдено',
            footer: { selectText: 'открыть', navigateText: 'переместиться', closeText: 'закрыть' },
          },
        },
      },
    },
  },
});
