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

// Independently signed with node:crypto before encoding the fields with URLSearchParams.
export const FORM_RAW = 'auth_date=1771409719&chat=%7B%22id%22%3A-9223372036854775808%2C%22type%22%3A%22CHAT%22%7D'
  + '&query_id=literal%2Bplus&user=%7B%22id%22%3A9223372036854775807%2C%22first_name%22%3A%22'
  + '%D0%9A%D0%BE%D1%82+%F0%9F%90%88+%2B+%2520%22%7D&hash=898629c8535e4a2b89fa8b93f9aafc35362161887228dec067ed7d5a2c777ee7';
