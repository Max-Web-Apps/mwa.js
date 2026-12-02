import type { MaxMethod } from '@mwa.js/bridge';

export class NotInitializedError extends Error {
  readonly name = 'NotInitializedError';
  readonly code = 'sdk_not_initialized';

  constructor() {
    super('Initialize the MAX SDK before calling this method.');
  }
}

export class MethodUnsupportedError extends Error {
  readonly name = 'MethodUnsupportedError';
  readonly code = 'method_unsupported';

  constructor(readonly method: MaxMethod) {
    super('MAX Bridge does not support ' + method + ' in this client.');
  }
}

export class NotMountedError extends Error {
  readonly name = 'NotMountedError';
  readonly code = 'component_not_mounted';

  constructor(readonly component: string) {
    super('Mount the MAX SDK component before using it: ' + component);
  }
}
