import { clothing, outfits } from '../../api/wardrobe';
import { navigate } from '../../router/router';
import { backLink, confirmOutfitDelete, empty, errorMessage, heading, load, submitForm } from '../components';
import { clothingCard } from '../clothingCard';
import { button, element, find, icon, link } from '../dom';

export function renderOutfitDetail(root: HTMLElement, id: number) {
  root.append(backLink('К наборам'));
  const content = element('div');
  root.append(content);
  void load(content, () => outfits.details(id), (outfit) => {
    const actions = element('div', 'actions');
    const edit = link('Редактировать', '/edit/' + id);
    edit.insertAdjacentHTML('afterbegin', icon('pencil'));
    const remove = button('Удалить', 'button danger-outline');
    remove.addEventListener('click', () => confirmOutfitDelete(outfit.name, async () => {
      await outfits.remove(id);
      if (root.isConnected) navigate('/', true);
    }));
    actions.append(edit, remove);
    content.replaceChildren();
    heading(content, outfit.name, undefined, actions);

    const section = element('section', 'surface detail-section');
    const controls = element('div', 'detail-controls');
    const title = element('h2', '', 'Состав набора');
    const picker = element('div', 'picker');
    const cards = element('div');
    controls.append(title, picker);
    section.append(controls, cards);
    content.append(section);
    let members = outfit.items;

    function showItems() {
      if (!members.length) {
        cards.replaceChildren(empty('Набор пуст', 'Выберите вещи из гардероба, чтобы собрать набор.'));
        return;
      }
      const grid = element('div', 'clothing-grid');
      for (const item of members) {
        const removeItem = button('Убрать из набора', 'button secondary');
        const feedback = element('p', 'form-error');
        feedback.setAttribute('role', 'alert');
        removeItem.addEventListener('click', async () => {
          removeItem.disabled = true;
          removeItem.textContent = 'Удаление…';
          feedback.textContent = '';
          try {
            await outfits.changeItem('DELETE', id, item.id);
            members = members.filter((member) => member.id !== item.id);
            if (section.isConnected) {
              updateItems();
              picker.querySelector<HTMLElement>('select, button, a')?.focus();
            }
          } catch (error) {
            feedback.textContent = errorMessage(error);
          } finally {
            removeItem.disabled = false;
            removeItem.textContent = 'Убрать из набора';
          }
        });
        const action = element('div', 'item-actions');
        action.append(removeItem, feedback);
        grid.append(clothingCard(item, action));
      }
      cards.replaceChildren(grid);
    }

    let refreshOptions = () => {};
    function updateItems() {
      showItems();
      refreshOptions();
    }
    showItems();
    void load(picker, clothing.list, (available) => {
      if (!available.length) {
        picker.replaceChildren(link('Открыть гардероб', '/clothes'));
        return;
      }
      const form = element('form', 'picker-form');
      form.innerHTML = '<fieldset><label><span class="sr-only">Вещь из гардероба</span><select name="item" required></select></label><button class="button primary" type="submit">Добавить вещь</button></fieldset><p class="form-error" role="alert"></p>';
      picker.replaceChildren(form);
      const select = find<HTMLSelectElement>(form, 'select');
      const submit = find<HTMLButtonElement>(form, 'button');
      refreshOptions = () => {
        const options = available.filter((item) => !members.some((member) => member.id === item.id));
        const first = new Option(options.length ? 'Выберите вещь' : 'Все вещи уже в наборе', '');
        select.replaceChildren(first, ...options.map((item) => new Option(item.name, String(item.id))));
        submit.disabled = select.disabled = !options.length;
      };
      refreshOptions();
      submitForm(form, async () => {
        const item = available.find((entry) => entry.id === Number(select.value));
        if (!item) return;
        await outfits.changeItem('POST', id, item.id);
        members = [...members, item];
        if (section.isConnected) updateItems();
      });
    });
  });
}

export function renderOutfitForm(root: HTMLElement, id?: number) {
  const back = id === undefined ? '/' : '/detail/' + id;
  root.append(backLink(id === undefined ? 'К наборам' : 'К набору', back));
  heading(root, id === undefined ? 'Новый набор' : 'Редактирование набора');
  const section = element('section', 'surface form-panel');
  root.append(section);

  function showForm(name = '') {
    section.innerHTML = '<form><fieldset><label>Название набора<input name="name" required maxlength="100" placeholder="Например, для прогулки"></label><p class="hint muted">До 100 символов.</p><p class="form-error" role="alert"></p><div class="actions"><button type="submit" class="button primary">Сохранить</button></div></fieldset></form>';
    const form = find<HTMLFormElement>(section, 'form');
    const input = find<HTMLInputElement>(form, 'input');
    input.value = name;
    find(form, '.actions').append(link('Отмена', back));
    submitForm(form, async () => {
      const value = input.value.trim();
      if (!value) throw new Error('Введите название набора.');
      const saved = await outfits.save(value, id);
      if (section.isConnected) navigate('/detail/' + saved.id, true);
    });
  }

  if (id === undefined) showForm();
  else void load(section, () => outfits.get(id), (outfit) => showForm(outfit.name));
}

