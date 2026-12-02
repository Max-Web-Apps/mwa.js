export class MaxEnvironmentError extends Error {
  readonly name = 'MaxEnvironmentError';
  readonly code = 'max_environment_unavailable';

  constructor() {
    super('MAX launch data or client transport is unavailable.');
  }
}

export class MaxBridgeError extends Error {
  readonly name = 'MaxBridgeError';

  constructor(readonly code: string, message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

export class MaxLaunchParamsError extends Error {
  readonly name = 'MaxLaunchParamsError';
  readonly code = 'invalid_launch_parameters';

  constructor(readonly reason: string) {
    super('Invalid MAX launch parameters: ' + reason);
  }
}

/** Rejection payload returned by the MAX client. */
export interface MaxClientError {
  error: { code: string; message?: string };
}

export function clientError(code: string): MaxClientError {
  return { error: { code: 'client.' + code } };
}
