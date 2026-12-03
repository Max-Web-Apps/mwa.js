import { isMWA, request, retrieveLaunchParams } from '@mwa.js/bridge';

export async function readClientViewport() {
  if (!isMWA()) return;

  const { platform, version } = retrieveLaunchParams();
  const size = await request('WebAppGetViewportSize');
  return { platform, version, size };
}
