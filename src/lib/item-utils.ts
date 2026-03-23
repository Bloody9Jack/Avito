import { CATEGORY_CONFIG, CategoryField } from '../config/categories';
import { Item, ItemCategory } from '../types/items';

const priceFormatter = new Intl.NumberFormat('ru-RU');
const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
});

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit',
  minute: '2-digit',
});

type ItemLike = {
  category: ItemCategory;
  description?: string;
  params: Record<string, unknown>;
};

export const isFilledValue = (value: unknown) =>
  value !== undefined && value !== null && String(value).trim() !== '';

export const formatPrice = (price: number | null) =>
  price === null ? 'Цена не указана' : `${priceFormatter.format(price)} ₽`;

export const formatDateTime = (value: string) =>
  `${dateFormatter.format(new Date(value))} ${timeFormatter.format(new Date(value))}`;

export const getCategoryLabel = (category: ItemCategory) =>
  CATEGORY_CONFIG[category].label;

export const getCategoryFields = (category: ItemCategory) =>
  CATEGORY_CONFIG[category].fields;

export const getFieldOptionLabel = (
  field: CategoryField,
  rawValue: unknown,
) => {
  if (!field.options || !isFilledValue(rawValue)) {
    return null;
  }

  const option = field.options.find(item => item.value === String(rawValue));
  return option ? option.label : null;
};

export const formatFieldValue = (field: CategoryField, rawValue: unknown) => {
  if (!isFilledValue(rawValue)) {
    return '';
  }

  const optionLabel = getFieldOptionLabel(field, rawValue);

  if (optionLabel) {
    return optionLabel;
  }

  return field.unit ? `${rawValue} ${field.unit}` : String(rawValue);
};

export const getItemMissingFields = (item: ItemLike) => {
  const missingFields: string[] = [];

  if (!isFilledValue(item.description)) {
    missingFields.push('Описание');
  }

  getCategoryFields(item.category).forEach(field => {
    if (!isFilledValue(item.params[field.key])) {
      missingFields.push(field.label);
    }
  });

  return missingFields;
};

export const getCharacteristicEntries = (item: Item) => {
  const params = item.params as Record<string, unknown>;

  return getCategoryFields(item.category).map(field => {
    const value = formatFieldValue(field, params[field.key]);

    return {
      label: field.label,
      value: value || 'Не указано',
      isMissing: !value,
    };
  });
};

export const getBackTarget = (state: unknown) => {
  if (
    state &&
    typeof state === 'object' &&
    'from' in state &&
    typeof (state as { from?: unknown }).from === 'string'
  ) {
    return (state as { from: string }).from;
  }

  return '/ads';
};
