export interface User {
  id: string;
  first_name: string;
  last_name?: string | null;
  username?: string | null;
  language_code?: string | null;
  photo_url?: string | null;
}

export interface Chat {
  id: string;
  type: 'DIALOG' | 'CHAT' | 'CHANNEL';
}

export interface InitData {
  auth_date: number;
  hash: string;
  query_id?: string;
  ip?: string;
  start_param?: string;
  user?: User;
  chat?: Chat;
}
