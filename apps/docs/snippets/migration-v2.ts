import { init, initData, type MaxWebApp } from '@mwa.js/sdk';

const webApp: MaxWebApp = {
  initData: 'query_id=mock',
  initDataUnsafe: {
    user: { id: '9223372036854775807', first_name: 'Анна' },
    chat: { id: '-100', type: 'CHAT' },
  },
};

const cleanup = init({ webApp });
initData.restore();
const userId: string | undefined = initData.unsafe()?.user?.id;
console.assert(userId === '9223372036854775807');
cleanup();
