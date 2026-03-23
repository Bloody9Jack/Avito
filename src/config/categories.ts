import { ItemCategory, LayoutMode, SortValue } from '../types/items';

export type FieldOption = {
  value: string;
  label: string;
};

export type CategoryField = {
  key: string;
  label: string;
  kind: 'text' | 'number' | 'select';
  placeholder: string;
  options?: FieldOption[];
  unit?: string;
};

export type CategoryConfig = {
  label: string;
  fields: CategoryField[];
};

export const ITEM_CATEGORIES: ItemCategory[] = [
  'auto',
  'electronics',
  'real_estate',
];

export const CATEGORY_CONFIG: Record<ItemCategory, CategoryConfig> = {
  auto: {
    label: 'Транспорт',
    fields: [
      {
        key: 'brand',
        label: 'Бренд',
        kind: 'text',
        placeholder: 'Например, Lada',
      },
      {
        key: 'model',
        label: 'Модель',
        kind: 'text',
        placeholder: 'Например, Granta',
      },
      {
        key: 'yearOfManufacture',
        label: 'Год выпуска',
        kind: 'number',
        placeholder: '2020',
      },
      {
        key: 'transmission',
        label: 'Коробка передач',
        kind: 'select',
        placeholder: 'Выберите тип',
        options: [
          { value: 'automatic', label: 'Автомат' },
          { value: 'manual', label: 'Механика' },
        ],
      },
      {
        key: 'mileage',
        label: 'Пробег',
        kind: 'number',
        placeholder: '102000',
        unit: 'км',
      },
      {
        key: 'enginePower',
        label: 'Мощность двигателя',
        kind: 'number',
        placeholder: '98',
        unit: 'л.с.',
      },
    ],
  },
  electronics: {
    label: 'Электроника',
    fields: [
      {
        key: 'type',
        label: 'Тип',
        kind: 'select',
        placeholder: 'Выберите тип',
        options: [
          { value: 'phone', label: 'Телефон' },
          { value: 'laptop', label: 'Ноутбук' },
          { value: 'misc', label: 'Другое' },
        ],
      },
      {
        key: 'brand',
        label: 'Бренд',
        kind: 'text',
        placeholder: 'Например, Apple',
      },
      {
        key: 'model',
        label: 'Модель',
        kind: 'text',
        placeholder: 'Например, MacBook Pro 16"',
      },
      {
        key: 'condition',
        label: 'Состояние',
        kind: 'select',
        placeholder: 'Выберите состояние',
        options: [
          { value: 'new', label: 'Новый' },
          { value: 'used', label: 'Б/у' },
        ],
      },
      {
        key: 'color',
        label: 'Цвет',
        kind: 'text',
        placeholder: 'Например, Чёрный',
      },
    ],
  },
  real_estate: {
    label: 'Недвижимость',
    fields: [
      {
        key: 'type',
        label: 'Тип объекта',
        kind: 'select',
        placeholder: 'Выберите тип',
        options: [
          { value: 'flat', label: 'Квартира' },
          { value: 'house', label: 'Дом' },
          { value: 'room', label: 'Комната' },
        ],
      },
      {
        key: 'address',
        label: 'Адрес',
        kind: 'text',
        placeholder: 'Улица, дом, квартира',
      },
      {
        key: 'area',
        label: 'Площадь',
        kind: 'number',
        placeholder: '45.2',
        unit: 'м²',
      },
      {
        key: 'floor',
        label: 'Этаж',
        kind: 'number',
        placeholder: '4',
      },
    ],
  },
};

export const CATEGORY_OPTIONS = ITEM_CATEGORIES.map(category => ({
  value: category,
  label: CATEGORY_CONFIG[category].label,
}));

export const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: 'createdAt:desc', label: 'По новизне (сначала новые)' },
  { value: 'createdAt:asc', label: 'По новизне (сначала старые)' },
  { value: 'title:asc', label: 'По названию (А-Я)' },
  { value: 'title:desc', label: 'По названию (Я-А)' },
];

export const LAYOUT_OPTIONS: Array<{ value: LayoutMode; label: string }> = [
  { value: 'grid', label: 'Сетка' },
  { value: 'list', label: 'Список' },
];

export const DEFAULT_SORT_VALUE: SortValue = 'createdAt:desc';
export const DEFAULT_LAYOUT: LayoutMode = 'grid';
export const ITEMS_PER_PAGE = 10;
export const DESCRIPTION_LIMIT = 1000;

export const isItemCategory = (value: string | null | undefined): value is ItemCategory =>
  ITEM_CATEGORIES.includes(value as ItemCategory);

export const isLayoutMode = (value: string | null | undefined): value is LayoutMode =>
  value === 'grid' || value === 'list';

export const isSortValue = (value: string | null | undefined): value is SortValue =>
  SORT_OPTIONS.some(option => option.value === value);
