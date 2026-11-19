import { createValidationServer } from './authorization-server.ts';

const server = createValidationServer(process.env.MAX_BOT_TOKEN ?? '');
server.listen(3001, '127.0.0.1', () => {
  console.log('Listening on http://127.0.0.1:3001/api/validate');
});
