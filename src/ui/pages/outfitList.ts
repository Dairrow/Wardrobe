import { outfits } from '../../api/wardrobe';
import { catalogPage, visiblePages } from '../../services/catalog';
import type { Outfit } from '../../types/models';
import { confirmOutfitDelete, empty, heading, load } from '../components';
import { button, element, find, icon, iconControl, link } from '../dom';

const dateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'medium' });

export function renderOutfitList(root: HTMLElement, params: URLSearchParams) {
  const create = link('Создать набор', '/create', 'button primary');
  create.insertAdjacentHTML('afterbegin', icon('plus'));
  heading(root, 'Мои наборы', 'Собирайте образы из вещей вашего гардероба.', create);

  const region = element('section', 'surface catalog');
  region.setAttribute('aria-label', 'Каталог наборов');
  root.append(region);
  void load(region, outfits.list, (records) => showCatalog(region, records, params));
}

function showCatalog(region: HTMLElement, initialRecords: Outfit[], params: URLSearchParams) {
  let records = initialRecords;
  region.innerHTML = `
    <div class="catalog-header"><h2>Все наборы</h2><span class="count"></span></div>
    <div class="filters">
      <label class="search"><span class="sr-only">Поиск по названию</span>${icon('search')}<input type="search" placeholder="Поиск по названию"></label>
      <label class="select-filter"><span>Состав</span><select data-filter>
        <option value="">Любой</option><option value="filled">С вещами</option><option value="empty">Пустые</option>
      </select></label>
      <label class="select-filter"><span>Сортировка</span><select data-sort>
        <option value="newest">Сначала новые</option><option value="oldest">Сначала старые</option>
        <option value="name">По названию</option><option value="items">По количеству вещей</option>
      </select></label>
    </div>
    <div class="results"></div>
    <div class="catalog-footer"><p class="muted" role="status" aria-atomic="true"></p><nav aria-label="Страницы наборов"></nav></div>`;

  const search = find<HTMLInputElement>(region, '[type="search"]');
  const filter = find<HTMLSelectElement>(region, '[data-filter]');
  const sort = find<HTMLSelectElement>(region, '[data-sort]');
  const results = find(region, '.results');
  const status = find(region, '[role="status"]');
  const pages = find(region, 'nav');
  search.value = params.get('q') ?? '';
  filter.value = params.get('composition') ?? '';
  sort.value = params.get('sort') ?? 'newest';
  if (!sort.value) sort.value = 'newest';
  let page = Number.parseInt(params.get('page') ?? '1', 10) || 1;

  function redraw(nextPage = page) {
    const { data, total, page: current, limit } = catalogPage(records, search.value, filter.value, sort.value, nextPage);
    page = current;
    const offset = (current - 1) * limit;
    find(region, '.count').textContent = String(records.length);
    status.textContent = total ? 'Показано ' + (offset + 1) + '–' + (offset + data.length) + ' из ' + total : 'Найдено: 0';
    const query = new URLSearchParams();
    if (search.value) query.set('q', search.value);
    if (filter.value) query.set('composition', filter.value);
    if (sort.value !== 'newest') query.set('sort', sort.value);
    if (page > 1) query.set('page', String(page));
    history.replaceState(null, '', '#/' + (query.size ? '?' + query.toString() : ''));

    pages.replaceChildren();
    if (data.length === 0) {
      const reset = button('Сбросить фильтры');
      reset.addEventListener('click', () => {
        search.value = filter.value = '';
        redraw(1);
        search.focus();
      });
      results.replaceChildren(records.length
        ? empty('Ничего не найдено', 'Измените запрос или состав в фильтре.', reset)
        : empty('Наборов пока нет', 'Создайте первый набор и добавьте вещи из гардероба.', link('Создать набор', '/create', 'button primary')));
      return;
    }

    results.replaceChildren(outfitTable(data, offset, (outfit) => {
      confirmOutfitDelete(outfit.name, async () => {
        await outfits.remove(outfit.id);
        if (!region.isConnected) return;
        records = records.filter((record) => record.id !== outfit.id);
        redraw();
        search.focus();
      });
    }));
    const last = Math.ceil(total / limit);
    if (last < 2) return;

    function selectPage(number: number) {
      redraw(number);
      pages.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
    }
    const previous = iconControl(button('', 'page-button'), 'left', 'Предыдущая страница');
    const next = iconControl(button('', 'page-button'), 'right', 'Следующая страница');
    previous.disabled = page === 1;
    next.disabled = page === last;
    previous.addEventListener('click', () => selectPage(page - 1));
    next.addEventListener('click', () => selectPage(page + 1));
    pages.append(previous);
    let previousNumber = 0;
    for (const number of visiblePages(page, last)) {
      if (number - previousNumber > 1) pages.append(element('span', 'page-gap', '…'));
      const control = button(String(number), 'page-button');
      control.setAttribute('aria-label', 'Страница ' + number);
      if (number === page) control.setAttribute('aria-current', 'page');
      control.addEventListener('click', () => selectPage(number));
      pages.append(control);
      previousNumber = number;
    }
    pages.append(next);
  }

  search.addEventListener('input', () => redraw(1));
  filter.addEventListener('change', () => redraw(1));
  sort.addEventListener('change', () => redraw(1));
  redraw();
}

function outfitTable(records: Outfit[], offset: number, remove: (outfit: Outfit) => void) {
  const table = element('table', 'outfit-table');
  table.innerHTML = '<caption class="sr-only">Наборы одежды</caption><thead><tr><th scope="col">№</th><th scope="col">Название</th><th scope="col">Состав</th><th scope="col" class="date-cell">Создан</th><th scope="col" class="actions-heading">Действия</th></tr></thead><tbody></tbody>';
  const body = find(table, 'tbody');
  records.forEach((outfit, index) => {
    const row = element('tr');
    const name = element('th', 'name-cell');
    name.scope = 'row';
    const detail = link(outfit.name, '/detail/' + outfit.id, 'record-link');
    const mark = element('span', 'record-icon');
    mark.innerHTML = icon('hanger');
    detail.prepend(mark);
    name.append(detail);
    const count = element('td');
    count.append(element('span', 'pill' + (outfit.itemCount ? ' filled' : ''), outfit.itemCount ? String(outfit.itemCount) + ' шт.' : 'Пусто'));
    const controls = element('td');
    const actions = element('div', 'row-actions');
    const open = iconControl(link('', '/detail/' + outfit.id, ''), 'right', 'Открыть «' + outfit.name + '»');
    const edit = iconControl(link('', '/edit/' + outfit.id, ''), 'pencil', 'Редактировать «' + outfit.name + '»');
    const del = iconControl(button('', 'danger-icon'), 'trash', 'Удалить «' + outfit.name + '»');
    del.addEventListener('click', () => remove(outfit));
    actions.append(open, edit, del);
    controls.append(actions);
    const timestamp = new Date(outfit.createdAt);
    const date = Number.isNaN(timestamp.getTime()) ? '—' : dateFormat.format(timestamp);
    row.append(element('td', 'row-number', String(offset + index + 1).padStart(2, '0')), name, count, element('td', 'muted date-cell', date), controls);
    body.append(row);
  });
  return table;
}
