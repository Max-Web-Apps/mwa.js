import { backButton, init, initData } from '@mwa.js/sdk';

export function mountMiniApp(profile: HTMLElement, navigateBack: () => void) {
  init();
  initData.restore();
  profile.textContent = initData.unsafe()?.user?.first_name ?? 'Гость';

  if (backButton.isSupported()) {
    backButton.mount();
    backButton.onClick(navigateBack);
    backButton.show();
  }
}
