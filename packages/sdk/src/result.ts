export type Result<E, T> =
  | { ok: true; data: T }
  | { ok: false; error: E };

export interface MaxOperationError {
  error: { code: string; message?: string };
}

function isMaxOperationError(value: unknown): value is MaxOperationError {
  return value !== null && typeof value === 'object'
    && 'error' in value && value.error !== null && typeof value.error === 'object'
    && 'code' in value.error && typeof value.error.code === 'string';
}

export async function safeOperation<T>(run: () => Promise<T>): Promise<Result<MaxOperationError, T>> {
  // Synchronous misuse (e.g. calling before init) is not a client refusal.
  const pending = run();
  try {
    return { ok: true, data: await pending };
  } catch (error) {
    if (!isMaxOperationError(error)) throw error;
    return { ok: false, error };
  }
}
