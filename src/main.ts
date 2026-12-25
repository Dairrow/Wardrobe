import './style.css';
import { logout, restoreSession } from './api/auth';
import { getSession } from './api/session';
import { initRouter, navigate, type Route } from './router/router';
import { find, element, icon, link, button } from './ui/dom';
import { empty, load } from './ui/components';
import { renderAuth } from './ui/pages/auth';
import { renderClothes, renderClothingForm } from './ui/pages/clothes';
import { renderOutfitDetail, renderOutfitForm } from './ui/pages/outfit';
import { renderOutfitList } from './ui/pages/outfitList';

const app = find(document, '#app');
let returnPath = '/';

function render(route: Route) {
  const session = getSession();
  const authPage = route.path === '/login' || route.path === '/register';
  if (!session && !authPage) {
    returnPath = route.path + (route.params.size ? '?' + route.params.toString() : '');
    navigate('/login', true);
    return;
  }
  if (session && authPage) {
    navigate('/', true);
    return;
  }

  const root = element('main');
  root.id = 'main';
  root.tabIndex = -1;
  if (!session) {
    app.replaceChildren(root);
    renderAuth(root, route.path === '/register', returnPath);
  } else {
    const shell = element('div', 'shell');
    const rail = element('aside', 'rail');
    rail.innerHTML = `
      <a class="brand" href="#/"><span class="brand-mark">${icon('hanger')}</span>Wardrobe</a>
      <nav aria-label="Основная навигация">
        <a href="#/" data-nav="outfits">${icon('layers')}<span>Наборы</span></a>
        <a href="#/clothes" data-nav="clothes">${icon('shirt')}<span>Гардероб</span></a>
      </nav>
      <div class="rail-account"></div>`;
    const wardrobePage = route.path.startsWith('/clothes');
    find(rail, wardrobePage ? '[data-nav="clothes"]' : '[data-nav="outfits"]').setAttribute('aria-current', 'location');
    const account = find(rail, '.rail-account');
    const email = element('span', 'account-email', session.email);
    email.title = session.email;
    const signOut = button('Выйти', 'button logout');
    signOut.insertAdjacentHTML('afterbegin', icon('logout'));
    const signOutError = element('p', 'sign-out-error');
    signOutError.setAttribute('role', 'alert');
    signOut.addEventListener('click', async () => {
      signOut.disabled = true;
      signOutError.textContent = '';
      try {
        await logout();
        returnPath = '/';
        navigate('/login', true);
      } catch {
        signOutError.textContent = 'Не удалось выйти. Повторите попытку.';
      } finally {
        signOut.disabled = false;
      }
    });
    account.append(email, signOut, signOutError);

    const pane = element('div', 'pane');
    const top = element('div', 'topbar');
    top.append(element('span', '', 'Мой гардероб'), element('span', 'top-divider', '/'),
      element('span', 'top-current', wardrobePage ? 'Вещи' : 'Наборы'));
    pane.append(top, root);
    shell.append(rail, pane);
    app.replaceChildren(shell);

    const outfitPath = /^\/(detail|edit)\/(\d+)$/.exec(route.path);
    const clothingId = Number(/^\/clothes\/edit\/(\d+)$/.exec(route.path)?.[1]);
    if (outfitPath && Number.isSafeInteger(Number(outfitPath[2])) && Number(outfitPath[2]) > 0) {
      const id = Number(outfitPath[2]);
      if (outfitPath[1] === 'detail') renderOutfitDetail(root, id);
      else renderOutfitForm(root, id);
    } else if (Number.isSafeInteger(clothingId) && clothingId > 0) {
      renderClothingForm(root, clothingId);
    } else {
      switch (route.path) {
        case '/': renderOutfitList(root, route.params); break;
        case '/create': renderOutfitForm(root); break;
        case '/clothes': renderClothes(root); break;
        case '/clothes/create': renderClothingForm(root); break;
        default: root.append(empty('Страница не найдена', 'Проверьте адрес или вернитесь к наборам.', link('К наборам', '/')));
      }
    }
  }

  document.title = (root.querySelector('h1')?.textContent ?? 'Личный гардероб') + ' · Wardrobe';
  window.scrollTo(0, 0);
  root.focus({ preventScroll: true });
}

find(document, '.skip').addEventListener('click', (event) => {
  event.preventDefault();
  find(document, '#main').focus();
});
window.addEventListener('session-expired', () => {
  returnPath = location.hash.slice(1) || '/';
  navigate('/login', true);
});
const startup = element('main');
startup.id = 'main';
startup.tabIndex = -1;
app.append(startup);
void load(startup, restoreSession, () => initRouter(render));
