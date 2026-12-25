import { clothing } from '../../api/wardrobe';
import { getSession } from '../../api/session';
import { navigate } from '../../router/router';
import type { ReferenceEntry } from '../../types/models';
import { backLink, confirmDelete, empty, heading, load, submitForm } from '../components';
import { clothingCard } from '../clothingCard';
import { button, element, find, icon, iconControl, link } from '../dom';

export function renderClothes(root: HTMLElement) {
  const canManage = getSession()?.isAdmin;
  const create = canManage ? createLink() : undefined;
  const description = canManage ? 'Откройте карточку, чтобы отредактировать вещь.' : 'Вещи, из которых можно собрать набор.';
  heading(root, 'Гардероб', description, create);
  const region = element('section', 'surface detail-section');
  root.append(region);
  function showEmpty() {
    region.replaceChildren(empty('В гардеробе пока пусто',
      canManage ? 'Добавьте вещь, чтобы включить её в набор.' : 'Добавление вещей доступно администратору.', canManage ? createLink() : undefined));
  }
  void load(region, clothing.list, (items) => {
    if (!items.length) {
      showEmpty();
      return;
    }
    region.replaceChildren(element('h2', 'section-title', 'Мои вещи'));
    const grid = element('div', 'clothing-grid');
    for (const item of items) {
      const card = clothingCard(item);
      if (canManage) {
        const edit = link('', '/clothes/edit/' + item.id, 'clothing-edit');
        edit.setAttribute('aria-label', 'Редактировать «' + item.name + '»');
        edit.append(card);
        const tile = element('div', 'clothing-tile');
        const remove = iconControl(button('', 'clothing-delete danger-icon'), 'trash', 'Удалить «' + item.name + '»');
        remove.addEventListener('click', () => confirmDelete(
          'Удалить вещь?',
          'Вещь «' + item.name + '» будет удалена из гардероба и из всех наборов, в которые входит.',
          async () => {
            await clothing.remove(item.id);
            if (!tile.isConnected) return;
            const neighbor = tile.nextElementSibling ?? tile.previousElementSibling;
            tile.remove();
            if (grid.childElementCount === 0) showEmpty();
            return neighbor?.querySelector<HTMLElement>('.clothing-edit') ?? create;
          },
        ));
        tile.append(edit, remove);
        grid.append(tile);
      } else {
        grid.append(card);
      }
    }
    region.append(grid);
  });
}

function createLink() {
  const create = link('Добавить вещь', '/clothes/create', 'button primary');
  create.insertAdjacentHTML('afterbegin', icon('plus'));
  return create;
}

export function renderClothingForm(root: HTMLElement, id?: number) {
  root.append(backLink('К гардеробу', '/clothes'));
  heading(root, id === undefined ? 'Новая вещь' : 'Редактирование вещи');
  const section = element('section', 'surface form-panel');
  root.append(section);
  if (!getSession()?.isAdmin) {
    section.append(empty('Доступ ограничен', 'Добавлять и редактировать вещи может администратор.'));
    return;
  }
  void load(section, () => Promise.all([
    clothing.categories(), clothing.brands(), id === undefined ? null : clothing.get(id),
  ]), ([categories, brands, item]) => {
    if (!categories.length || !brands.length) {
      section.replaceChildren(empty('Нет категорий или брендов', 'Для сохранения вещи нужны оба справочника в API.'));
      return;
    }
    section.innerHTML = `
      <form><fieldset>
        <label>Название<input name="Name" required maxlength="${item ? 150 : 100}"></label>
        <div class="field-pair">
          <label>Категория<select name="CategoryId" required></select></label>
          <label>Бренд<select name="BrandId" required></select></label>
        </div>
        <label>Цена<input name="Price" type="number" min="0.01" max="100000" step="0.01" required></label>
        <input type="hidden" name="__Invariant" value="Price">
        <label>Фото <span class="muted">(необязательно)</span><input name="Image" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-hint"></label>
        <p id="photo-hint" class="hint muted">${item?.imagePath ? 'Текущее фото сохранится, если не выбрать новое. ' : ''}JPG, PNG или WebP, до 5 МБ.</p>
        <p class="form-error" role="alert"></p>
        <div class="actions"><button class="button primary" type="submit">Сохранить</button><a class="button secondary" href="#/clothes">Отмена</a></div>
      </fieldset></form>`;
    const form = find<HTMLFormElement>(section, 'form');
    function options(field: string, entries: ReferenceEntry[], current?: string) {
      const select = find<HTMLSelectElement>(form, '[name="' + field + '"]');
      select.append(new Option('Выберите', ''),
        ...entries.map((entry) => new Option(entry.name, String(entry.id))));
      const selected = entries.find((entry) => entry.name === current);
      if (selected) select.value = String(selected.id);
    }
    options('CategoryId', categories, item?.categoryName);
    options('BrandId', brands, item?.brandName);
    if (item) {
      find<HTMLInputElement>(form, '[name="Name"]').value = item.name;
      find<HTMLInputElement>(form, '[name="Price"]').value = String(item.price);
    }
    submitForm(form, async () => {
      const fields = new FormData(form);
      const name = String(fields.get('Name')).trim();
      if (!name) throw new Error('Введите название вещи.');
      fields.set('Name', name);
      const image = fields.get('Image');
      if (image instanceof File) {
        if (!image.name) fields.delete('Image');
        else if (!image.size || image.size > 5 * 1024 * 1024 || !/\.(jpe?g|png|webp)$/i.test(image.name)) {
          throw new Error('Выберите непустое фото в формате JPG, PNG или WebP размером до 5 МБ.');
        }
      }
      await clothing.save(fields, id);
      if (section.isConnected) navigate('/clothes', true);
    });
  });
}
