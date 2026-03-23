export type ItemCategory = 'auto' | 'real_estate' | 'electronics';

export type SortColumn = 'title' | 'createdAt';
export type SortDirection = 'asc' | 'desc';

export type SortValue =
  | 'createdAt:desc'
  | 'createdAt:asc'
  | 'title:asc'
  | 'title:desc';

export type LayoutMode = 'grid' | 'list';

type NumericFieldValue = number | string;

export type AutoItemParams = {
  brand?: string;
  model?: string;
  yearOfManufacture?: NumericFieldValue;
  transmission?: 'automatic' | 'manual';
  mileage?: NumericFieldValue;
  enginePower?: NumericFieldValue;
};

export type RealEstateItemParams = {
  type?: 'flat' | 'house' | 'room';
  address?: string;
  area?: NumericFieldValue;
  floor?: NumericFieldValue;
};

export type ElectronicsItemParams = {
  type?: 'phone' | 'laptop' | 'misc';
  brand?: string;
  model?: string;
  condition?: 'new' | 'used';
  color?: string;
};

export type Item = {
  id: number;
  title: string;
  description?: string;
  price: number | null;
  createdAt: string;
  updatedAt: string;
} & (
  | {
      category: 'auto';
      params: AutoItemParams;
    }
  | {
      category: 'real_estate';
      params: RealEstateItemParams;
    }
  | {
      category: 'electronics';
      params: ElectronicsItemParams;
    }
);

export type ItemWithRevision = Item & {
  needsRevision: boolean;
};

export type ListItemSummary = {
  category: ItemCategory;
  title: string;
  price: number | null;
  needsRevision: boolean;
};

export type ListItem = ListItemSummary & {
  id: number;
};

export type ItemsResponse = {
  items: ListItem[];
  total: number;
};

export type ItemUpdateInput = {
  category: ItemCategory;
  title: string;
  description?: string;
  price: number;
  params: AutoItemParams | RealEstateItemParams | ElectronicsItemParams;
};

export type ItemSuggestionInput = {
  category: ItemCategory;
  title: string;
  description?: string;
  price?: number;
  params: AutoItemParams | RealEstateItemParams | ElectronicsItemParams;
};

export type DescriptionSuggestionResponse = {
  model: string;
  suggestion: string;
};

export type PriceSuggestionResponse = {
  model: string;
  reasoning: string;
  suggestedPrice: number;
};
