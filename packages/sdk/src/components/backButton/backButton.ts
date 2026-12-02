import { createComponent } from '../../component.js';
import { getSession, getState } from '../../globals.js';
import { assertSupported, isSupported } from '../../is-supported.js';
import { invoke } from '../../method.js';

const core = createComponent('backButton');
const methods = ['BackButton.show', 'BackButton.hide', 'BackButton.onClick', 'BackButton.offClick'] as const;

function setVisibility(visible: boolean): void {
  const { session, mounted } = core.requireMounted();
  const button = session.webApp.BackButton;
  const method = visible ? 'show' : 'hide';
  invoke(session, `BackButton.${method}`, button, button?.[method]);
  core.update(session, mounted.lifecycle, button!.isVisible);
}

export const backButton = {
  isSupported: () => isSupported(...methods),
  isMounted: core.isMounted,
  isVisible: core.select(visible => visible ?? false),
  mount(): void {
    const session = getSession();
    assertSupported(session, ...methods);
    core.mount(session, session.webApp.BackButton!.isVisible);
  },
  unmount: core.unmount,
  show: () => setVisibility(true),
  hide: () => setVisibility(false),
  onClick(callback: VoidFunction): VoidFunction {
    const { session, mounted } = core.requireMounted();
    assertSupported(session, 'BackButton.offClick');
    const button = session.webApp.BackButton;
    const { lifecycle } = mounted;
    let subscribed = true;
    const listener = () => {
      if (subscribed && getState().components.backButton?.lifecycle === lifecycle) callback();
    };
    const unsubscribe = () => {
      if (!subscribed) return;
      subscribed = false;
      lifecycle.cleanups.delete(unsubscribe);
      button!.offClick!.call(button, listener);
    };
    lifecycle.cleanups.add(unsubscribe);
    try {
      invoke(session, 'BackButton.onClick', button, button?.onClick, listener);
    } catch (error) {
      try {
        unsubscribe();
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'Failed to subscribe to the MAX back button.');
      }
      throw error;
    }
    return unsubscribe;
  },
};
