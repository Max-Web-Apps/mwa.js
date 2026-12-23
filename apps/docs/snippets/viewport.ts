import { viewport } from '@mwa.js/sdk';

export async function showViewport(label: HTMLElement) {
  if (!viewport.isSupported()) return;

  try {
    await viewport.mount();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return;
    throw error;
  }
  label.textContent = `${viewport.width()} × ${viewport.height()}`;

  return () => viewport.unmount();
}
