import type { ClothingItem } from '../types/models';
import { element, icon } from './dom';

export function clothingCard(item: ClothingItem, action?: HTMLElement) {
  const card = element('article', 'clothing-card');
  const media = element('div', 'clothing-media');
  media.innerHTML = icon('shirt');
  const path = item.imagePath?.replace(/^\//, '');
  if (path && /^uploads\/[\w.-]+$/.test(path)) {
    const image = element('img');
    image.src = '/' + path;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove());
    media.append(image);
  }
  const content = element('div', 'clothing-content');
  content.append(
    element('h3', '', item.name),
    element('p', 'muted', [item.categoryName, item.brandName].filter(Boolean).join(' · ')),
    element('p', 'price', new Intl.NumberFormat('ru', { maximumFractionDigits: 2 }).format(item.price)),
  );
  if (action) content.append(action);
  card.append(media, content);
  return card;
}
