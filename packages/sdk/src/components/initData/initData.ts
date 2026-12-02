import { getSession, selectState, updateState } from '../../globals.js';

export const initData = {
  raw: selectState(snapshot => snapshot.restoredInitData?.initData),
  unsafe: selectState(snapshot => snapshot.restoredInitData?.initDataUnsafe),
  restore(): void {
    const session = getSession();
    updateState(session, snapshot => snapshot.restoredInitData === session.launchParams
      ? snapshot
      : { ...snapshot, restoredInitData: session.launchParams });
  },
};
