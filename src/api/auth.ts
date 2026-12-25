import { request } from './client';
import { startSession } from './session';
import type { Credentials, Registration } from '../types/models';

export async function login(credentials: Credentials, isCurrent: () => boolean) {
  const result = await request<{ token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }, false);

  if (isCurrent()) startSession(result.token, credentials.email);
}

export function register(credentials: Registration) {
  return request<void>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }, false);
}
