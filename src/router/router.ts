export interface Route {
  path: string;
  params: URLSearchParams;
}

export function navigate(path: string, replace = false) {
  const hash = '#' + path;
  if (location.hash === hash) return;
  if (replace) history.replaceState(null, '', hash);
  else history.pushState(null, '', hash);
  window.dispatchEvent(new Event('hashchange'));
}

export function initRouter(render: (route: Route) => void) {
  function handleRoute() {
    const [path, query] = location.hash.slice(1).split('?', 2);
    render({ path: path || '/', params: new URLSearchParams(query) });
  }

  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}
