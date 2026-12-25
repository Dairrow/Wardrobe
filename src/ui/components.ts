import { button, element, find, icon, link } from './dom';

export function loading(target: HTMLElement, label = 'Загрузка…') {
  const state = element('div', 'state');
  state.setAttribute('role', 'status');
  state.append(element('span', 'spinner'), element('p', '', label));
  target.replaceChildren(state);
}

export function empty(title: string, description: string, action?: HTMLElement) {
  const state = element('div', 'state');
  const mark = element('span', 'state-icon');
  mark.innerHTML = icon('hanger');
  state.append(mark, element('h2', '', title), element('p', '', description));
  if (action) state.append(action);
  return state;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить операцию.';
}

export function showError(target: HTMLElement, error: unknown, retry: () => void) {
  const retryButton = button('Повторить');
  retryButton.addEventListener('click', retry);
  target.replaceChildren(empty('Не удалось загрузить данные', errorMessage(error), retryButton));
}

export async function load<T>(target: HTMLElement, fetchData: () => Promise<T>, show: (data: T) => void) {
  loading(target);
  try {
    const data = await fetchData();
    if (target.isConnected) show(data);
  } catch (error) {
    if (target.isConnected) showError(target, error, () => { void load(target, fetchData, show); });
  }
}

export function heading(root: HTMLElement, title: string, description?: string, action?: HTMLElement) {
  const header = element('header', 'page-heading');
  const copy = element('div');
  copy.append(element('h1', '', title));
  if (description) copy.append(element('p', 'muted', description));
  header.append(copy);
  if (action) header.append(action);
  root.append(header);
}

export function backLink(text: string, path = '/') {
  const anchor = link(text, path, 'back');
  anchor.insertAdjacentHTML('afterbegin', icon('arrow'));
  return anchor;
}

export function submitForm(form: HTMLFormElement, operation: () => Promise<void>, pendingText = 'Сохранение…') {
  const submit = find<HTMLButtonElement>(form, '[type="submit"]');
  const feedback = find(form, '[role="alert"]');
  const fieldset = find<HTMLFieldSetElement>(form, 'fieldset');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (fieldset.disabled) return;
    const label = submit.textContent;
    feedback.textContent = '';
    submit.textContent = pendingText;
    try {
      const task = operation();
      fieldset.disabled = true;
      await task;
    } catch (error) {
      feedback.textContent = errorMessage(error);
    } finally {
      submit.textContent = label;
      fieldset.disabled = false;
    }
  });
}

export function confirmOutfitDelete(name: string, remove: () => Promise<void>) {
  confirmDelete('Удалить набор?', 'Набор «' + name + '» будет удалён. Его вещи останутся в гардеробе.', remove);
}

export function confirmDelete(title: string, description: string, remove: () => Promise<HTMLElement | void>) {
  const dialog = element('dialog', 'dialog');
  dialog.setAttribute('aria-labelledby', 'delete-title');
  dialog.setAttribute('aria-describedby', 'delete-description');
  dialog.innerHTML = '<h2 id="delete-title"></h2><p id="delete-description"></p><p class="form-error" role="alert"></p><div class="actions"></div>';
  find(dialog, '#delete-title').textContent = title;
  find(dialog, '#delete-description').textContent = description;
  const cancel = button('Отмена');
  const confirm = button('Удалить', 'button danger');
  find(dialog, '.actions').append(cancel, confirm);
  cancel.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('cancel', (event) => {
    if (confirm.disabled) event.preventDefault();
  });
  confirm.addEventListener('click', async () => {
    confirm.disabled = cancel.disabled = true;
    confirm.textContent = 'Удаление…';
    find(dialog, '[role="alert"]').textContent = '';
    try {
      const nextFocus = await remove();
      dialog.close();
      nextFocus?.focus();
    } catch (error) {
      find(dialog, '[role="alert"]').textContent = errorMessage(error);
    } finally {
      confirm.disabled = cancel.disabled = false;
      confirm.textContent = 'Удалить';
    }
  });
  const host = document.querySelector('#main') ?? document.body;
  host.append(dialog);
  dialog.showModal();
  cancel.focus();
}
