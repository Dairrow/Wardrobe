import { request } from './client';
import type { ClothingItem, Outfit, OutfitDetail, ReferenceEntry } from '../types/models';

export const outfits = {
  list: () => request<Outfit[]>('/outfits'),
  get: (id: number) => request<Outfit>('/outfits/' + id),
  details: (id: number) => request<OutfitDetail>('/outfitItems/outfit/' + id + '/details'),
  save: (name: string, id?: number) => request<Outfit>(id === undefined ? '/outfits' : '/outfits/' + id, {
    method: id === undefined ? 'POST' : 'PUT',
    body: JSON.stringify({ name }),
  }),
  remove: (id: number) => request<void>('/outfits/' + id, { method: 'DELETE' }),
  changeItem: (method: 'POST' | 'DELETE', outfitId: number, clothingItemId: number) =>
    request<unknown>('/outfitItems', { method, body: JSON.stringify({ outfitId, clothingItemId }) }),
};

export const clothing = {
  list: () => request<ClothingItem[]>('/clothingItems'),
  get: (id: number) => request<ClothingItem>('/clothingItems/' + id),
  categories: () => request<ReferenceEntry[]>('/categories'),
  brands: () => request<ReferenceEntry[]>('/brands'),
  save: (form: FormData, id?: number) => request<ClothingItem>(id === undefined ? '/clothingItems' : '/clothingItems/' + id, {
    method: id === undefined ? 'POST' : 'PUT',
    body: form,
  }),
  remove: (id: number) => request<void>('/clothingItems/' + id, { method: 'DELETE' }),
};
