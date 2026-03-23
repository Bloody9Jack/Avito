import { CATEGORY_CONFIG, DESCRIPTION_LIMIT, isItemCategory } from '../config/categories';
import {
  Item,
  ItemCategory,
  ItemSuggestionInput,
  ItemUpdateInput,
} from '../types/items';
import { getItemMissingFields, isFilledValue } from './item-utils';

export type ItemFormState = {
  category: ItemCategory;
  title: string;
  price: string;
  description: string;
  params: Record<string, string>;
};

export const buildFormParams = (
  category: ItemCategory,
  source: Record<string, unknown> = {},
) => {
  const params: Record<string, string> = {};

  CATEGORY_CONFIG[category].fields.forEach(field => {
    params[field.key] = isFilledValue(source[field.key])
      ? String(source[field.key])
      : '';
  });

  return params;
};

export const createFormState = (item: Item): ItemFormState => {
  return {
    category: item.category,
    title: item.title,
    price: item.price === null ? '' : String(item.price),
    description: item.description ?? '',
    params: buildFormParams(item.category, item.params as Record<string, unknown>),
  };
};

export const normalizeDraftFormState = (
  value: unknown,
  fallbackCategory: ItemCategory,
) => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const rawDraft = value as Partial<ItemFormState>;
  const category = isItemCategory(rawDraft.category)
    ? rawDraft.category
    : fallbackCategory;

  return {
    category,
    title: typeof rawDraft.title === 'string' ? rawDraft.title : '',
    price: typeof rawDraft.price === 'string' ? rawDraft.price : '',
    description:
      typeof rawDraft.description === 'string' ? rawDraft.description : '',
    params: buildFormParams(
      category,
      rawDraft.params && typeof rawDraft.params === 'object'
        ? (rawDraft.params as Record<string, unknown>)
        : {},
    ),
  };
};

export const getFormValidationErrors = (formState: ItemFormState) => {
  const errors: Record<string, string> = {};

  if (!formState.title.trim()) {
    errors.title = 'Укажите название объявления';
  }

  if (!formState.price.trim()) {
    errors.price = 'Укажите цену';
  } else {
    const parsedPrice = Number(formState.price);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errors.price = 'Цена должна быть числом больше или равным 0';
    }
  }

  if (formState.description.length > DESCRIPTION_LIMIT) {
    errors.description = `Описание не должно превышать ${DESCRIPTION_LIMIT} символов`;
  }

  return errors;
};

export const buildParamsForCategory = (
  category: ItemCategory,
  source: Record<string, unknown>,
) => buildFormParams(category, source);

export const createUpdatePayload = (formState: ItemFormState): ItemUpdateInput => {
  const params = buildPayloadParams(formState);

  return {
    category: formState.category,
    title: formState.title.trim(),
    description: formState.description.trim(),
    price: Number(formState.price),
    params,
  } as ItemUpdateInput;
};

export const createSuggestionPayload = (
  formState: ItemFormState,
): ItemSuggestionInput => {
  const params = buildPayloadParams(formState);

  return {
    category: formState.category,
    title: formState.title.trim(),
    description: formState.description.trim() || undefined,
    price: formState.price.trim() ? Number(formState.price) : undefined,
    params,
  } as ItemSuggestionInput;
};

const buildPayloadParams = (formState: ItemFormState) => {
  const params: Record<string, string | number> = {};

  CATEGORY_CONFIG[formState.category].fields.forEach(field => {
    const rawValue = formState.params[field.key]?.trim();

    if (!rawValue) {
      return;
    }

    if (field.kind === 'number') {
      params[field.key] = Number(rawValue);
      return;
    }

    params[field.key] = rawValue;
  });

  return params;
};

export const getFormMissingFields = (formState: ItemFormState) =>
  getItemMissingFields({
    category: formState.category,
    description: formState.description,
    params: formState.params,
  });
