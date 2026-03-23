import {
  DEFAULT_LAYOUT,
  DEFAULT_SORT_VALUE,
  isItemCategory,
  isLayoutMode,
  isSortValue,
} from '../config/categories';
import {
  ItemCategory,
  LayoutMode,
  SortColumn,
  SortDirection,
  SortValue,
} from '../types/items';

export type AdsListSearchState = {
  q: string;
  page: number;
  categories: ItemCategory[];
  needsRevision: boolean;
  sort: SortValue;
  layout: LayoutMode;
};

export const DEFAULT_ADS_SEARCH_STATE: AdsListSearchState = {
  q: '',
  page: 1,
  categories: [],
  needsRevision: false,
  sort: DEFAULT_SORT_VALUE,
  layout: DEFAULT_LAYOUT,
};

export const parseAdsListSearchParams = (searchParams: URLSearchParams) => {
  const categories = (searchParams.get('categories') ?? '')
    .split(',')
    .map(value => value.trim())
    .filter(isItemCategory);

  return {
    q: searchParams.get('q') ?? '',
    page: parsePositivePage(searchParams.get('page')),
    categories,
    needsRevision:
      searchParams.get('needsRevision') === '1' ||
      searchParams.get('needsRevision') === 'true',
    sort: isSortValue(searchParams.get('sort'))
      ? (searchParams.get('sort') as SortValue)
      : DEFAULT_SORT_VALUE,
    layout: isLayoutMode(searchParams.get('layout'))
      ? (searchParams.get('layout') as LayoutMode)
      : DEFAULT_LAYOUT,
  };
};

export const buildAdsListSearchParams = (state: AdsListSearchState) => {
  const params = new URLSearchParams();

  if (state.q.trim()) {
    params.set('q', state.q.trim());
  }

  if (state.page > 1) {
    params.set('page', String(state.page));
  }

  if (state.categories.length) {
    params.set('categories', state.categories.join(','));
  }

  if (state.needsRevision) {
    params.set('needsRevision', '1');
  }

  if (state.sort !== DEFAULT_SORT_VALUE) {
    params.set('sort', state.sort);
  }

  if (state.layout !== DEFAULT_LAYOUT) {
    params.set('layout', state.layout);
  }

  return params;
};

export const mapSortValueToApi = (sortValue: SortValue) => {
  const [sortColumn, sortDirection] = sortValue.split(':') as [
    SortColumn,
    SortDirection,
  ];

  return {
    sortColumn,
    sortDirection,
  };
};

export const isDefaultAdsSearchState = (state: AdsListSearchState) =>
  state.q === DEFAULT_ADS_SEARCH_STATE.q &&
  state.page === DEFAULT_ADS_SEARCH_STATE.page &&
  state.needsRevision === DEFAULT_ADS_SEARCH_STATE.needsRevision &&
  state.sort === DEFAULT_ADS_SEARCH_STATE.sort &&
  state.layout === DEFAULT_ADS_SEARCH_STATE.layout &&
  state.categories.length === 0;

const parsePositivePage = (value: string | null) => {
  const parsed = Number.parseInt(value ?? '', 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }

  return parsed;
};
