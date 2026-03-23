import { ItemFormState } from './forms';

const DRAFT_PREFIX = 'avito-seller-draft';

const getDraftKey = (id: number) => `${DRAFT_PREFIX}:${id}`;

export const loadItemDraft = (id: number) => {
  const rawDraft = window.localStorage.getItem(getDraftKey(id));

  if (!rawDraft) {
    return null;
  }

  try {
    return JSON.parse(rawDraft) as unknown;
  } catch {
    return null;
  }
};

export const saveItemDraft = (id: number, formState: ItemFormState) => {
  window.localStorage.setItem(getDraftKey(id), JSON.stringify(formState));
};

export const clearItemDraft = (id: number) => {
  window.localStorage.removeItem(getDraftKey(id));
};
