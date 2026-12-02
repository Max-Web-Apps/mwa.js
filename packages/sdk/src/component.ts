import { NotMountedError } from './errors.js';
import {
  getSession, getState, runCleanups, selectState, updateState,
  type ComponentStates, type Lifecycle, type Mounted, type Session,
} from './globals.js';

export function createComponent<K extends keyof ComponentStates>(name: K) {
  type Value = ComponentStates[K];

  return {
    isMounted: selectState(snapshot => snapshot.components[name] !== undefined),
    select<T>(project: (value: Value | undefined) => T) {
      return selectState(snapshot => project(snapshot.components[name]?.value));
    },
    mount(session: Session, value: Value): void {
      const snapshot = getState();
      if (snapshot.session !== session || snapshot.components[name]) return;

      const lifecycle: Lifecycle = {
        cleanups: new Set(),
        dispose() {
          session.cleanups.delete(lifecycle.dispose);
          updateState(session, current => {
            if (current.components[name]?.lifecycle !== lifecycle) return current;
            const components = { ...current.components };
            delete components[name];
            return { ...current, components };
          });
          runCleanups(lifecycle.cleanups, 'Failed to clean up MAX SDK component: ' + name);
        },
      };
      session.cleanups.add(lifecycle.dispose);
      updateState(session, current => ({
        ...current,
        components: { ...current.components, [name]: { lifecycle, value } },
      }));
    },
    unmount(): void {
      getState().components[name]?.lifecycle.dispose();
    },
    requireMounted(): { session: Session; mounted: Mounted<Value> } {
      const session = getSession();
      const mounted = getState().components[name];
      if (!mounted) throw new NotMountedError(name);
      return { session, mounted };
    },
    update(session: Session, lifecycle: Lifecycle, value: Value): void {
      updateState(session, current => {
        const mounted = current.components[name];
        if (mounted?.lifecycle !== lifecycle || Object.is(mounted.value, value)) return current;
        return { ...current, components: { ...current.components, [name]: { lifecycle, value } } };
      });
    },
  };
}
