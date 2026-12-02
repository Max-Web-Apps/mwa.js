export type InitDataErrorCode =
  | 'invalid_url'
  | 'missing_web_app_data'
  | 'malformed_parameters'
  | 'duplicate_parameter'
  | 'missing_hash'
  | 'invalid_hash'
  | 'invalid_signature'
  | 'invalid_auth_date'
  | 'expired'
  | 'invalid_payload';

export class InitDataError extends Error {
  readonly name = 'InitDataError';

  constructor(readonly code: InitDataErrorCode, message: string) {
    super(message);
  }
}
