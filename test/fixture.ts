export const TOKEN = 'fixture-token';
export const AUTH_DATE = 1771409719;

// Computed independently with Python hmac over the decoded, sorted pairs below.
const hash = 'ab5c5d4666818692e01baf624933bbbab732d853a6ca620464376b87fadb087d';

export const RAW = [
  ['query_id', 'max-fixture'],
  ['auth_date', String(AUTH_DATE)],
  ['user', '{"id":9007199254740993,"first_name":"Лео + & = %","username":null,"photo_url":null}'],
  ['chat', '{"id":-9223372036854775808,"type":"DIALOG"}'],
  ['start_param', 'a+b%20&= Привет'],
  ['extra', 'included'],
  ['hash', hash],
].map(([key, value]) => key + '=' + encodeURIComponent(value!)).join('&');
