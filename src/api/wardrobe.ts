import { request } from './client';
import type { ClothingItem, Outfit, OutfitDetail, ReferenceEntry } from '../types/models';

type OutfitSummary = Pick<Outfit, 'id' | 'name'> & Partial<Pick<Outfit, 'createdAt' | 'itemCount'>>;

async function listOutfits(): Promise<Outfit[]> {
  const records = await request<OutfitSummary[]>('/outfits');
  const results: Outfit[] = [];
  const batchSize = 8;
  for (let offset = 0; offset < records.length; offset += batchSize) {
    const batch = await Promise.all(records.slice(offset, offset + batchSize).map(async (record) => ({
      ...record,
      createdAt: record.createdAt ?? '',
      itemCount: record.itemCount ?? (await request<unknown[]>('/outfitItems/outfit/' + record.id)).length,
    })));
    results.push(...batch);
  }
  return results;
}

export const outfits = {
  list: listOutfits,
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
