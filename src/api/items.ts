import { CATEGORY_CONFIG } from '../config/categories';
import { getItemMissingFields } from '../lib/item-utils';
import {
  DescriptionSuggestionResponse,
  Item,
  ItemCategory,
  ItemSuggestionInput,
  ItemUpdateInput,
  ItemsResponse,
  ItemWithRevision,
  ListItem,
  ListItemSummary,
  PriceSuggestionResponse,
  SortColumn,
  SortDirection,
} from '../types/items';

const BACKEND_BASE_URL = '';
const OLLAMA_GENERATE_URL = '/ollama/api/generate';
const OLLAMA_MODEL = 'llama3';
const ITEMS_INDEX_STORAGE_KEY = 'avito-items-index-cache:v1';

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class IdResolutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IdResolutionError';
  }
}

type ItemsQuery = {
  q?: string;
  limit: number;
  skip: number;
  categories: ItemCategory[];
  needsRevision: boolean;
  sortColumn?: SortColumn;
  sortDirection?: SortDirection;
};

type BackendItemsResponse = {
  items: ListItemSummary[];
  total: number;
};

type OllamaGenerateResponse = {
  model: string;
  response: string;
};

const doesItemNeedRevision = (item: Pick<Item, 'category' | 'description' | 'params'>) =>
  getItemMissingFields({
    category: item.category,
    description: item.description,
    params: item.params as Record<string, unknown>,
  }).length > 0;

const cloneIndexedItem = (item: ItemWithRevision): ItemWithRevision => ({
  ...item,
  params: { ...(item.params as Record<string, unknown>) },
});

let itemsIndexCache: ItemWithRevision[] | null = null;
let itemsIndexPromise: Promise<ItemWithRevision[]> | null = null;

const loadItemsIndexFromStorage = (): ItemWithRevision[] | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const rawIndex = window.localStorage.getItem(ITEMS_INDEX_STORAGE_KEY);

    if (!rawIndex) {
      return null;
    }

    const parsedIndex = JSON.parse(rawIndex) as unknown;

    if (!Array.isArray(parsedIndex)) {
      return null;
    }

    const indexedItems = parsedIndex.filter(
      (item): item is ItemWithRevision =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ItemWithRevision).id === 'number' &&
        typeof (item as ItemWithRevision).title === 'string' &&
        typeof (item as ItemWithRevision).createdAt === 'string' &&
        typeof (item as ItemWithRevision).updatedAt === 'string' &&
        typeof (item as ItemWithRevision).category === 'string' &&
        typeof (item as ItemWithRevision).params === 'object',
    );

    if (!indexedItems.length) {
      return null;
    }

    return indexedItems.map(cloneIndexedItem);
  } catch {
    return null;
  }
};

const persistItemsIndex = (items: ItemWithRevision[]) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      ITEMS_INDEX_STORAGE_KEY,
      JSON.stringify(items.map(cloneIndexedItem)),
    );
  } catch {
    // ignore storage issues
  }
};

const clearItemsIndexStorage = () => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(ITEMS_INDEX_STORAGE_KEY);
  } catch {
    // ignore storage issues
  }
};

const getCachedItemsIndex = () => {
  if (itemsIndexCache) {
    return itemsIndexCache;
  }

  const storedIndex = loadItemsIndexFromStorage();

  if (storedIndex) {
    itemsIndexCache = storedIndex;
    return storedIndex;
  }

  return null;
};

const getApiErrorMessage = (payload: unknown, fallback: string) => {
  if (
    payload &&
    typeof payload === 'object' &&
    'error' in payload &&
    typeof (payload as { error?: unknown }).error === 'string'
  ) {
    return (payload as { error: string }).error;
  }

  return fallback;
};

const request = async <T>(
  url: string,
  init: RequestInit,
  signal?: AbortSignal,
) => {
  const response = await fetch(url, {
    ...init,
    signal,
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });

  const rawBody = await response.text();
  const payload = parseJsonSafely(rawBody);

  if (!response.ok) {
    throw new ApiError(
      getApiErrorMessage(payload, 'Не удалось загрузить данные. Попробуйте ещё раз.'),
      response.status,
    );
  }

  return payload as T;
};

const backendRequest = <T>(
  path: string,
  init: RequestInit,
  signal?: AbortSignal,
) => request<T>(`${BACKEND_BASE_URL}${path}`, init, signal);

const parseJsonSafely = (value: string) => {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
};

const buildItemsSearchParams = (query: ItemsQuery) => {
  const searchParams = new URLSearchParams({
    limit: String(query.limit),
    skip: String(query.skip),
  });

  if (query.q?.trim()) {
    searchParams.set('q', query.q.trim());
  }

  if (query.categories.length) {
    searchParams.set('categories', query.categories.join(','));
  }

  if (query.needsRevision) {
    searchParams.set('needsRevision', 'true');
  }

  if (query.sortColumn) {
    searchParams.set('sortColumn', query.sortColumn);
  }

  if (query.sortDirection) {
    searchParams.set('sortDirection', query.sortDirection);
  }

  return searchParams;
};

const fetchItemsRaw = (query: ItemsQuery, signal?: AbortSignal) =>
  backendRequest<BackendItemsResponse>(
    `/items?${buildItemsSearchParams(query).toString()}`,
    { method: 'GET' },
    signal,
  );

const buildListItemKey = (item: Pick<ListItemSummary, 'category' | 'title' | 'price'>) =>
  [item.category, item.title, item.price ?? ''].join('::');

const invalidateItemsIndex = () => {
  itemsIndexCache = null;
  itemsIndexPromise = null;
  clearItemsIndexStorage();
};

const upsertItemInIndex = (item: ItemWithRevision) => {
  const nextItems = [...(getCachedItemsIndex() ?? [])];
  const itemIndex = nextItems.findIndex(candidate => candidate.id === item.id);

  if (itemIndex === -1) {
    nextItems.push(cloneIndexedItem(item));
  } else {
    nextItems[itemIndex] = cloneIndexedItem(item);
  }

  itemsIndexCache = nextItems;
  persistItemsIndex(nextItems);
};

const fetchOverallItemsTotal = async (signal?: AbortSignal) => {
  const result = await fetchItemsRaw(
    {
      q: '',
      limit: 1,
      skip: 0,
      categories: [],
      needsRevision: false,
    },
    signal,
  );

  return result.total;
};

const buildItemsIndex = async (signal?: AbortSignal) => {
  const total = await fetchOverallItemsTotal(signal);

  if (total === 0) {
    persistItemsIndex([]);
    return [];
  }

  const probeCount = Math.max(total * 2, total + 10);
  const idsToProbe = Array.from({ length: probeCount }, (_, index) => index + 1);
  const settledItems = await Promise.allSettled(
    idsToProbe.map(id => backendRequest<ItemWithRevision>(`/items/${id}`, { method: 'GET' }, signal)),
  );

  if (signal?.aborted) {
    throw new DOMException('The request was aborted.', 'AbortError');
  }

  const items = settledItems
    .flatMap(result => (result.status === 'fulfilled' ? [result.value] : []))
    .sort((firstItem, secondItem) => firstItem.id - secondItem.id);

  if (items.length < total) {
    throw new Error(
      'Не удалось подготовить список объявлений. Попробуйте обновить страницу.',
    );
  }

  persistItemsIndex(items);

  return items.map(cloneIndexedItem);
};

const getItemsIndex = async (signal?: AbortSignal) => {
  const cachedItems = getCachedItemsIndex();

  if (cachedItems) {
    return cachedItems;
  }

  if (!itemsIndexPromise) {
    itemsIndexPromise = buildItemsIndex(signal)
      .then(items => {
        itemsIndexCache = items;
        return items;
      })
      .finally(() => {
        itemsIndexPromise = null;
      });
  }

  return itemsIndexPromise;
};

const mapListItemsWithIndex = (
  items: ListItemSummary[],
  indexedItems: ItemWithRevision[],
): ListItem[] => {
  const idsByKey = new Map<string, number[]>();
  const usedIdsByKey = new Map<string, number>();

  indexedItems.forEach(item => {
    const key = buildListItemKey(item);
    const ids = idsByKey.get(key) ?? [];
    ids.push(item.id);
    idsByKey.set(key, ids);
  });

  return items.map(item => {
    const key = buildListItemKey(item);
    const matchingIds = idsByKey.get(key) ?? [];
    const nextIndex = usedIdsByKey.get(key) ?? 0;
    const resolvedId = matchingIds[nextIndex];

    if (!resolvedId) {
      throw new IdResolutionError(
        'Не удалось открыть часть объявлений. Попробуйте обновить страницу.',
      );
    }

    usedIdsByKey.set(key, nextIndex + 1);

    return {
      ...item,
      id: resolvedId,
    };
  });
};

const resolveListItemIds = async (
  items: ListItemSummary[],
  signal?: AbortSignal,
): Promise<ListItem[]> => {
  try {
    return mapListItemsWithIndex(items, await getItemsIndex(signal));
  } catch (error) {
    if (!(error instanceof IdResolutionError)) {
      throw error;
    }

    const freshItemsIndex = await buildItemsIndex(signal);
    itemsIndexCache = freshItemsIndex;

    return mapListItemsWithIndex(items, freshItemsIndex);
  }
};

const formatPromptParams = (payload: ItemSuggestionInput) => {
  const params = payload.params as Record<string, unknown>;

  return CATEGORY_CONFIG[payload.category].fields
    .flatMap(field => {
      const rawValue = params[field.key];

      if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
        return [];
      }

      const optionLabel = field.options?.find(option => option.value === String(rawValue))?.label;
      const formattedValue = optionLabel
        ? optionLabel
        : field.unit
          ? `${rawValue} ${field.unit}`
          : String(rawValue);

      return [`- ${field.label}: ${formattedValue}`];
    })
    .join('\n');
};

const formatItemContextForPrompt = (payload: ItemSuggestionInput) => {
  const categoryLabel = CATEGORY_CONFIG[payload.category].label;
  const paramsBlock = formatPromptParams(payload);

  return [
    `Категория: ${categoryLabel}`,
    `Название: ${payload.title}`,
    payload.price !== undefined ? `Цена: ${payload.price} ₽` : 'Цена: не указана',
    paramsBlock ? `Характеристики:\n${paramsBlock}` : 'Характеристики: не указаны',
    payload.description?.trim()
      ? `Текущее описание:\n${payload.description.trim()}`
      : 'Текущее описание: отсутствует',
  ].join('\n');
};

const buildDescriptionPrompt = (payload: ItemSuggestionInput) => {
  const hasDescription = Boolean(payload.description?.trim());

  return [
    'Ты помогаешь продавцу Авито улучшать объявления.',
    hasDescription
      ? 'Улучши текущее описание объявления на русском языке.'
      : 'Сгенерируй описание объявления на русском языке.',
    'Не придумывай факты и характеристики, которых нет в карточке.',
    'Сделай текст естественным, полезным и продающим.',
    'Длина: 3-5 предложений.',
    'Верни только готовый текст описания без markdown, заголовков и пояснений.',
    '',
    formatItemContextForPrompt(payload),
  ].join('\n');
};

const buildPricePrompt = (payload: ItemSuggestionInput) => {
  return [
    'Ты помогаешь продавцу Авито оценить рыночную цену объявления.',
    'Оцени ориентир по цене на основе категории, названия, характеристик и описания.',
    'Не выдумывай отсутствующие характеристики.',
    'Верни только валидный JSON без markdown и без пояснений вне JSON.',
    'Формат ответа:',
    '{"suggestedPrice": 12345, "reasoning": "Краткое объяснение в 1-2 предложениях"}',
    '',
    formatItemContextForPrompt(payload),
  ].join('\n');
};

const generateWithOllama = (prompt: string, signal?: AbortSignal) =>
  request<OllamaGenerateResponse>(
    OLLAMA_GENERATE_URL,
    {
      method: 'POST',
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
      }),
    },
    signal,
  );

const extractJsonObject = (value: string) => {
  const fencedMatch = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const source = (fencedMatch?.[1] ?? value).trim();
  const jsonMatch = source.match(/\{[\s\S]*\}/);

  return jsonMatch?.[0] ?? null;
};

const parsePriceSuggestion = (
  response: OllamaGenerateResponse,
): PriceSuggestionResponse => {
  const jsonSource = extractJsonObject(response.response);

  if (jsonSource) {
    try {
      const parsed = JSON.parse(jsonSource) as {
        suggestedPrice?: unknown;
        reasoning?: unknown;
      };
      const suggestedPrice = Number(parsed.suggestedPrice);
      const reasoning =
        typeof parsed.reasoning === 'string' ? parsed.reasoning.trim() : '';

      if (Number.isFinite(suggestedPrice) && reasoning) {
        return {
          model: response.model,
          suggestedPrice: Math.round(suggestedPrice),
          reasoning,
        };
      }
    } catch {
      // fall through to text parsing
    }
  }

  const fallbackPriceMatch = response.response.match(/\d[\d\s.,]*/);
  const suggestedPrice = fallbackPriceMatch
    ? Number(fallbackPriceMatch[0].replace(/[^\d]/g, ''))
    : NaN;

  if (!Number.isFinite(suggestedPrice)) {
    throw new Error('Не получилось подобрать цену. Попробуйте ещё раз.');
  }

  return {
    model: response.model,
    suggestedPrice,
    reasoning: response.response.trim(),
  };
};

export const fetchItems = async (
  query: ItemsQuery,
  signal?: AbortSignal,
): Promise<ItemsResponse> => {
  const result = await fetchItemsRaw(query, signal);
  const items = await resolveListItemIds(result.items, signal);

  return {
    items,
    total: result.total,
  };
};

export const fetchItemsTotal = async (signal?: AbortSignal) => {
  if (signal?.aborted) {
    throw new DOMException('The request was aborted.', 'AbortError');
  }

  return fetchOverallItemsTotal(signal);
};

export const fetchItem = async (id: number, signal?: AbortSignal) => {
  const item = await backendRequest<ItemWithRevision>(`/items/${id}`, { method: 'GET' }, signal);
  upsertItemInIndex(item);
  return item;
};

export const updateItem = async (
  id: number,
  payload: ItemUpdateInput,
  signal?: AbortSignal,
) => {
  const result = await backendRequest<{ success: boolean }>(
    `/items/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    signal,
  );

  if (itemsIndexCache) {
    const currentItem = itemsIndexCache.find(item => item.id === id);

    if (currentItem) {
      upsertItemInIndex({
        ...currentItem,
        ...payload,
        updatedAt: new Date().toISOString(),
        needsRevision: doesItemNeedRevision(payload),
      } as ItemWithRevision);
    } else {
      invalidateItemsIndex();
    }
  }

  return result;
};

export const requestDescriptionSuggestion = async (
  payload: ItemSuggestionInput,
  signal?: AbortSignal,
): Promise<DescriptionSuggestionResponse> => {
  const response = await generateWithOllama(buildDescriptionPrompt(payload), signal);
  const suggestion = response.response.trim().replace(/^["'\s]+|["'\s]+$/g, '');

  if (!suggestion) {
    throw new Error('Не получилось подготовить текст. Попробуйте ещё раз.');
  }

  return {
    model: response.model,
    suggestion,
  };
};

export const requestPriceSuggestion = async (
  payload: ItemSuggestionInput,
  signal?: AbortSignal,
): Promise<PriceSuggestionResponse> =>
  parsePriceSuggestion(await generateWithOllama(buildPricePrompt(payload), signal));

export const getReadableErrorMessage = (error: unknown) => {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    return 'Запрос был прерван';
  }

  if (error instanceof TypeError && error.message === 'Failed to fetch') {
    return 'Не удалось связаться с сервисом. Проверьте, что сервер и помощник запущены.';
  }

  if (error instanceof Error) {
    return error.message || 'Произошла непредвиденная ошибка';
  }

  return 'Произошла непредвиденная ошибка';
};
