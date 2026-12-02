import type { MaxWebApp } from '@mwa.js/bridge';

import { createComponent } from '../../component.js';
import { getSession } from '../../globals.js';
import { assertSupported, isSupported } from '../../is-supported.js';
import { invoke } from '../../method.js';

const core = createComponent('closingBehavior');
const methods = ['enableClosingConfirmation', 'disableClosingConfirmation'] as const;
// MAX has no getter for confirmation; remember successful commands for the same bridge.
const confirmation = new WeakMap<MaxWebApp, boolean>();

function setConfirmation(enabled: boolean): void {
  const { session, mounted } = core.requireMounted();
  const { webApp } = session;
  const method = enabled ? 'enableClosingConfirmation' : 'disableClosingConfirmation';
  invoke(session, method, webApp, webApp[method]);
  confirmation.set(webApp, enabled);
  core.update(session, mounted.lifecycle, enabled);
}

export const closingBehavior = {
  isSupported: () => isSupported(...methods),
  isMounted: core.isMounted,
  isConfirmationEnabled: core.select(enabled => enabled ?? false),
  mount(): void {
    const session = getSession();
    assertSupported(session, ...methods);
    core.mount(session, confirmation.get(session.webApp) ?? false);
  },
  unmount: core.unmount,
  enableConfirmation: () => setConfirmation(true),
  disableConfirmation: () => setConfirmation(false),
};
