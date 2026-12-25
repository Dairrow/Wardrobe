export interface Outfit {
  id: number;
  name: string;
  createdAt: string;
  itemCount: number;
}

export interface ClothingItem {
  id: number;
  name: string;
  price: number;
  categoryName: string;
  brandName: string;
  imagePath: string | null;
}

export interface OutfitDetail {
  id: number;
  name: string;
  items: ClothingItem[];
}

export interface ReferenceEntry {
  id: number;
  name: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  username: string;
}
