import { backButton, init, launchParams, supports } from '@mwa.js/sdk';

export function mountMiniApp(profile: HTMLElement, navigateBack: () => void) {
  const dispose = init();
  profile.textContent = launchParams()?.initDataUnsafe?.user?.first_name ?? 'Гость';

  if (supports('BackButton.show') && supports('BackButton.onClick') && supports('BackButton.offClick')) {
    backButton.onClick(navigateBack);
    backButton.show();
  }

  return dispose;
}
