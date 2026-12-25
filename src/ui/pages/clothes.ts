import { clothing } from '../../api/wardrobe';
import { getSession } from '../../api/session';
import { navigate } from '../../router/router';
import type { ReferenceEntry } from '../../types/models';
import { backLink, empty, heading, load, submitForm } from '../components';
import { clothingCard } from '../clothingCard';
import { element, find, icon, link } from '../dom';

export function renderClothes(root: HTMLElement) {
  const canCreate = getSession()?.isAdmin;
  const create = canCreate ? createLink() : undefined;
  heading(root, 'Гардероб', 'Вещи, из которых можно собрать набор.', create);
  const region = element('section', 'surface detail-section');
  root.append(region);
  void load(region, clothing.list, (items) => {
    if (!items.length) {
      region.replaceChildren(empty('В гардеробе пока пусто',
        canCreate ? 'Добавьте вещь, чтобы включить её в набор.' : 'Добавление вещей доступно администратору.', canCreate ? createLink() : undefined));
      return;
    }
    region.replaceChildren(element('h2', 'section-title', 'Мои вещи'));
    const grid = element('div', 'clothing-grid');
    grid.append(...items.map((item) => clothingCard(item)));
    region.append(grid);
  });
}

function createLink() {
  const create = link('Добавить вещь', '/clothes/create', 'button primary');
  create.insertAdjacentHTML('afterbegin', icon('plus'));
  return create;
}

export function renderClothingForm(root: HTMLElement) {
  root.append(backLink('К гардеробу', '/clothes'));
  heading(root, 'Новая вещь');
  const section = element('section', 'surface form-panel');
  root.append(section);
  if (!getSession()?.isAdmin) {
    section.append(empty('Доступ ограничен', 'Добавление вещей доступно администратору.'));
    return;
  }
  void load(section, () => Promise.all([clothing.categories(), clothing.brands()]), ([categories, brands]) => {
    if (!categories.length || !brands.length) {
      section.replaceChildren(empty('Нет категорий или брендов', 'Для добавления вещи нужны оба справочника в API.'));
      return;
    }
    section.innerHTML = `
      <form><fieldset>
        <label>Название<input name="Name" required maxlength="100"></label>
        <div class="field-pair">
          <label>Категория<select name="CategoryId" required></select></label>
          <label>Бренд<select name="BrandId" required></select></label>
        </div>
        <label>Цена<input name="Price" type="number" min="0.01" max="100000" step="0.01" required></label>
        <input type="hidden" name="__Invariant" value="Price">
        <label>Фото <span class="muted">(необязательно)</span><input name="Image" type="file" accept="image/jpeg,image/png,image/webp"></label>
        <p class="form-error" role="alert"></p>
        <div class="actions"><button class="button primary" type="submit">Сохранить</button><a class="button secondary" href="#/clothes">Отмена</a></div>
      </fieldset></form>`;
    const form = find<HTMLFormElement>(section, 'form');
    function options(field: string, entries: ReferenceEntry[]) {
      find(form, '[name="' + field + '"]').append(new Option('Выберите', ''),
        ...entries.map((entry) => new Option(entry.name, String(entry.id))));
    }
    options('CategoryId', categories);
    options('BrandId', brands);
    submitForm(form, async () => {
      const fields = new FormData(form);
      const name = String(fields.get('Name')).trim();
      if (!name) throw new Error('Введите название вещи.');
      fields.set('Name', name);
      const image = fields.get('Image');
      if (image instanceof File && !image.size) fields.delete('Image');
      await clothing.create(fields);
      if (section.isConnected) navigate('/clothes', true);
    });
  });
}
