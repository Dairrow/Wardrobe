export function find<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const node = root.querySelector<T>(selector);
  if (!node) throw new Error('Элемент не найден: ' + selector);
  return node;
}

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K, className = '', text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function link(text: string, path: string, className = 'button secondary') {
  const anchor = element('a', className, text);
  anchor.href = '#' + path;
  return anchor;
}

const paths = {
  hanger: '<path d="M9 7a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1-1.5 2.4l9 5a1 1 0 0 1-.5 2h-17a1 1 0 0 1-.5-2l9-5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  shirt: '<path d="m16 4 5 3-2 5-3-1v9H8v-9l-3 1-2-5 5-3a4 4 0 0 0 8 0Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pencil: '<path d="m15 5 4 4M4 20l5-1L20 8l-4-4L5 15l-1 5Z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M19 12H5m7-7-7 7 7 7"/>',
  logout: '<path d="M10 4H4v16h6m4-4 4-4-4-4m-5 4h9"/>',
};

export function icon(name: keyof typeof paths) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
}

export function iconControl<T extends HTMLButtonElement | HTMLAnchorElement>(control: T, symbol: keyof typeof paths, label: string) {
  control.classList.add('icon-control');
  control.innerHTML = icon(symbol);
  control.setAttribute('aria-label', label);
  control.title = label;
  return control;
}

export function button(text: string, className = 'button secondary') {
  const control = element('button', className, text);
  control.type = 'button';
  return control;
}
