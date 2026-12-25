import { request } from './client';
import { clearSession, startSession, type Session } from './session';
import { ApiError } from '../types/api';
import type { Credentials, Registration } from '../types/models';

export async function login(credentials: Credentials, isCurrent: () => boolean) {
  await request<void>('/auth/session', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }, false);

  const profile = await request<Session>('/auth/session', {}, false);
  if (isCurrent()) startSession(profile);
}

export async function restoreSession() {
  try {
    startSession(await request<Session>('/auth/session', {}, false));
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }
}

export async function logout() {
  await request<void>('/auth/session', { method: 'DELETE' }, false);
  clearSession();
}

export function register(credentials: Registration) {
  return request<void>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }, false);
}
