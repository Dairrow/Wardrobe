import { login, register } from '../../api/auth';
import { sessionExpired } from '../../api/session';
import { navigate } from '../../router/router';
import { submitForm } from '../components';
import { find, icon } from '../dom';

export function renderAuth(root: HTMLElement, registration: boolean, returnPath: string) {
  root.classList.add('auth-page');
  root.innerHTML = `
    <div class="auth-visual" aria-hidden="true">
      <div class="brand"><span class="brand-mark">${icon('hanger')}</span>Wardrobe</div>
      <div class="auth-art">${icon('hanger')}</div>
      <div class="auth-message">Гардероб<br>в деталях.</div>
    </div>
    <div class="auth-content">
      <div class="auth-inner">
        <h1>${registration ? 'Регистрация' : 'Вход в Wardrobe'}</h1>
        <p class="muted">${registration ? 'Создайте аккаунт, чтобы сохранять свои наборы.' : 'Войдите, чтобы управлять одеждой и наборами.'}</p>
        <p class="session-note" role="status"></p>
        <form>
          <fieldset>
            ${registration ? '<label>Имя пользователя<input name="username" autocomplete="username" required maxlength="100"></label>' : ''}
            <label>Электронная почта<input type="email" name="email" autocomplete="email" required></label>
            <label>Пароль<input type="password" name="password" autocomplete="${registration ? 'new-password' : 'current-password'}" ${registration ? 'minlength="6"' : ''} required></label>
            ${registration ? '<p class="muted hint">Минимум 6 символов.</p>' : ''}
            <p class="form-error" role="alert"></p>
            <button type="submit" class="button primary">${registration ? 'Создать аккаунт' : 'Войти'}</button>
          </fieldset>
        </form>
        <p class="auth-switch">${registration ? 'Есть аккаунт? <a href="#/login">Войти</a>' : 'Впервые здесь? <a href="#/register">Зарегистрироваться</a>'}</p>
      </div>
    </div>`;
  if (!registration && sessionExpired()) {
    find(root, '.session-note').textContent = 'Сессия истекла. Войдите снова.';
  }
  const form = find<HTMLFormElement>(root, 'form');
  submitForm(form, async () => {
    const fields = new FormData(form);
    const credentials = { email: String(fields.get('email')).trim(), password: String(fields.get('password')) };
    if (registration) {
      const username = String(fields.get('username')).trim();
      if (!username) throw new Error('Введите имя пользователя.');
      await register({ ...credentials, username });
      if (!root.isConnected) return;
    }
    await login(credentials, () => root.isConnected);
    if (root.isConnected) navigate(returnPath, true);
  }, registration ? 'Регистрация…' : 'Вход…');
}
