import type { LaunchParams, MaxWebApp, ViewportSize } from '@mwa.js/bridge';

import { NotInitializedError } from './errors.js';
import { createStore } from './store.js';

export interface Session {
  readonly webApp: MaxWebApp;
  readonly launchParams: LaunchParams;
  readonly cleanups: Set<VoidFunction>;
}

export interface Lifecycle {
  readonly cleanups: Set<VoidFunction>;
  readonly dispose: VoidFunction;
}

export interface ComponentStates {
  backButton: boolean;
  closingBehavior: boolean;
  viewport: Readonly<ViewportSize>;
}

export interface Mounted<T> {
  readonly lifecycle: Lifecycle;
  readonly value: T;
}

interface State {
  readonly session: Session | undefined;
  readonly restoredInitData: LaunchParams | undefined;
  readonly components: { readonly [K in keyof ComponentStates]?: Mounted<ComponentStates[K]> };
}

const state = createStore<State>({ session: undefined, restoredInitData: undefined, components: {} });

export const getState = state.get;
export const selectState = state.select;
export const isInitialized = state.select(snapshot => snapshot.session !== undefined);
export const launchParams = state.select(snapshot => snapshot.session?.launchParams);

export function getSession(): Session {
  const { session } = state.get();
  if (!session) throw new NotInitializedError();
  return session;
}

export function updateState(session: Session, update: (snapshot: State) => State): void {
  const snapshot = state.get();
  if (snapshot.session === session) state.set(update(snapshot));
}

export function runCleanups(cleanups: Set<VoidFunction>, message: string): void {
  const pending = [...cleanups];
  cleanups.clear();
  const failures: unknown[] = [];
  for (const cleanup of pending) {
    try {
      cleanup();
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length) throw new AggregateError(failures, message);
}

export function replaceSession(session: Session | undefined): void {
  const previous = state.get().session;
  try {
    // Reset all snapshots together, even if a subscriber starts another session.
    state.set({ session, restoredInitData: undefined, components: {} });
  } finally {
    if (previous) runCleanups(previous.cleanups, 'Failed to clean up the previous MAX SDK session.');
  }
}
