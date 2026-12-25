import { clearSession, getSession } from './session';
import { ApiError, type ErrorBody } from '../types/api';

const statusText: Record<number, string> = {
  400: 'Проверьте введённые данные.',
  401: 'Неверная почта или пароль.',
  403: 'У вашей учётной записи нет доступа к этому действию.',
  404: 'Запись не найдена.',
  409: 'Такая запись уже существует.',
  413: 'Файл слишком большой.',
};

export async function request<T>(path: string, options: RequestInit = {}, handleExpiry = true): Promise<T> {
  const session = handleExpiry ? getSession() : null;
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (typeof options.body === 'string') headers.set('Content-Type', 'application/json');
  headers.set('X-Wardrobe-Request', 'browser');

  let response: Response;
  try {
    response = await fetch('/api' + path, { ...options, headers, cache: 'no-store', credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'Нет связи с Wardrobe API. Проверьте подключение и повторите попытку.');
  }

  if (response.status === 401 && session && session === getSession()) {
    clearSession(true);
    window.dispatchEvent(new Event('session-expired'));
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null) as ErrorBody | null;
    const details = body?.errors ? Object.values(body.errors).flat().join(' ') : '';
    const fallback = response.status >= 500
      ? 'Wardrobe API временно недоступен. Повторите попытку.'
      : (statusText[response.status] || 'Запрос не выполнен.');
    throw new ApiError(response.status, details || fallback);
  }

  const body = await response.text();
  if (!body) return undefined as T;
  try {
    return JSON.parse(body) as T;
  } catch {
    throw new ApiError(response.status, 'Сервер вернул ответ в неожиданном формате.');
  }
}
