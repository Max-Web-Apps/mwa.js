import { isMMA, request, retrieveLaunchParams } from '@mwa.js/bridge';

export async function readClientViewport() {
  if (!isMMA()) return;

  const { platform, version } = retrieveLaunchParams();
  const size = await request('WebAppGetViewportSize');
  return { platform, version, size };
}
