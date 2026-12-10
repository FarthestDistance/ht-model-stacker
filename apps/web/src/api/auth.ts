import type { User } from '@model-stacker/data';
import { request } from './client';

export interface LoginParams {
  account: string;
  password: string;
}

export function loginByPassword(params: LoginParams): Promise<{ token: string }> {
  return request('/auth/login', { method: 'POST', body: JSON.stringify(params) });
}

export function getUserProfile(): Promise<User> {
  return request('/auth/me');
}
