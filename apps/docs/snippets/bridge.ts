import { getWebApp, isMMA, retrieveLaunchParams, supports } from '@mwa.js/bridge';

export async function readClientContext() {
  const webApp = getWebApp();
  if (!webApp || !isMMA(webApp)) return;

  const { platform, version } = retrieveLaunchParams(webApp);
  const context = supports('getLaunchContext', webApp) ? await webApp.getLaunchContext?.() : undefined;
  return { platform, version, entryPoint: context?.entryPoint };
}
