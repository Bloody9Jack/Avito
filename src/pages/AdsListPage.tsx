import React, { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  DEFAULT_ADS_SEARCH_STATE,
  buildAdsListSearchParams,
  isDefaultAdsSearchState,
  mapSortValueToApi,
  parseAdsListSearchParams,
} from '../lib/list-query';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  fetchItems,
  fetchItemsTotal,
  getReadableErrorMessage,
} from '../api/items';
import {
  DEFAULT_LAYOUT,
  ITEMS_PER_PAGE,
  LAYOUT_OPTIONS,
  SORT_OPTIONS,
} from '../config/categories';
import { LayoutMode, ListItem } from '../types/items';
import { PageFrame } from '../components/common/PageFrame';
import { FiltersPanel } from '../components/ads/FiltersPanel';
import { AdsCard } from '../components/ads/AdsCard';
import { Pagination } from '../components/ads/Pagination';
import { StatusBlock } from '../components/common/StatusBlock';
import './AdsListPage.scss';

type AdsListState = {
  items: ListItem[];
  total: number;
  isLoading: boolean;
  error: string | null;
};

const initialState: AdsListState = {
  items: [],
  total: 0,
  isLoading: true,
  error: null,
};

const getAdsCountLabel = (count: number) => {
  const remainder10 = count % 10;
  const remainder100 = count % 100;

  if (remainder10 === 1 && remainder100 !== 11) {
    return `${count} объявление`;
  }

  if (
    remainder10 >= 2 &&
    remainder10 <= 4 &&
    (remainder100 < 12 || remainder100 > 14)
  ) {
    return `${count} объявления`;
  }

  return `${count} объявлений`;
};

export const AdsListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseAdsListSearchParams(searchParams);
  const selectedCategoriesKey = filters.categories.join(',');
  const [listState, setListState] = useState<AdsListState>(initialState);
  const [overallTotal, setOverallTotal] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState(filters.q);
  const [requestVersion, setRequestVersion] = useState(0);
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const location = useLocation();

  useEffect(() => {
    setSearchInput(filters.q);
  }, [filters.q]);

  useEffect(() => {
    if (debouncedSearch === filters.q) {
      return;
    }

    const nextState = {
      ...filters,
      q: debouncedSearch,
      page: 1,
    };

    setSearchParams(buildAdsListSearchParams(nextState), { replace: true });
  }, [debouncedSearch, filters, setSearchParams]);

  useEffect(() => {
    const abortController = new AbortController();
    const { sortColumn, sortDirection } = mapSortValueToApi(filters.sort);

    setListState(previousState => ({
      ...previousState,
      isLoading: true,
      error: null,
    }));

    fetchItems(
      {
        q: filters.q,
        limit: ITEMS_PER_PAGE,
        skip: (filters.page - 1) * ITEMS_PER_PAGE,
        categories: filters.categories,
        needsRevision: filters.needsRevision,
        sortColumn,
        sortDirection,
      },
      abortController.signal,
    )
      .then(result => {
        const totalPages = Math.max(1, Math.ceil(result.total / ITEMS_PER_PAGE));

        if (result.total > 0 && filters.page > totalPages) {
          setSearchParams(
            buildAdsListSearchParams({
              ...filters,
              page: totalPages,
            }),
            { replace: true },
          );
          return;
        }

        setListState({
          items: result.items,
          total: result.total,
          isLoading: false,
          error: null,
        });
      })
      .catch(error => {
        if (abortController.signal.aborted) {
          return;
        }

        setListState(previousState => ({
          ...previousState,
          isLoading: false,
          error: getReadableErrorMessage(error),
        }));
      });

    return () => {
      abortController.abort();
    };
  }, [
    filters.page,
    filters.q,
    filters.needsRevision,
    filters.sort,
    requestVersion,
    selectedCategoriesKey,
    setSearchParams,
  ]);

  useEffect(() => {
    const abortController = new AbortController();

    fetchItemsTotal(abortController.signal)
      .then(result => {
        setOverallTotal(result);
      })
      .catch(() => {
        if (abortController.signal.aborted) {
          return;
        }

        setOverallTotal(null);
      });

    return () => {
      abortController.abort();
    };
  }, [requestVersion]);

  const applyFilters = (
    nextState: typeof filters,
    replace = false,
  ) => {
    setSearchParams(buildAdsListSearchParams(nextState), { replace });
  };

  const handleCategoryToggle = (category: typeof filters.categories[number]) => {
    const categories = filters.categories.includes(category)
      ? filters.categories.filter(item => item !== category)
      : [...filters.categories, category];

    applyFilters({
      ...filters,
      categories,
      page: 1,
    });
  };

  const handleReset = () => {
    setSearchInput('');
    applyFilters(DEFAULT_ADS_SEARCH_STATE);
  };

  const totalPages = Math.max(1, Math.ceil(listState.total / ITEMS_PER_PAGE));
  const backTarget = `${location.pathname}${location.search}`;
  const hasResults = listState.items.length > 0;

  return (
    <PageFrame className="page-surface--listing">
      <header className="page-topbar">
        <div className="page-topbar__meta">
          <h1 className="page-title">Мои объявления</h1>
          <p className="page-subtitle">{getAdsCountLabel(overallTotal ?? listState.total)}</p>
        </div>
      </header>

      <div className="toolbar">
        <div className="toolbar__row toolbar__search">
          <label className="search-field" aria-label="Поиск по названию объявления">
            <span className="search-field__icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle
                  cx="9.166"
                  cy="9.166"
                  r="5.833"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="M13.334 13.334L16.666 16.666"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <input
              type="search"
              placeholder="Найти объявление..."
              value={searchInput}
              onChange={event => setSearchInput(event.target.value)}
            />
          </label>
        </div>

        <div className="toolbar__row toolbar__controls">
          <div className="layout-toggle" aria-label="Выбор отображения">
            {LAYOUT_OPTIONS.map(option => (
              <button
                key={option.value}
                className={`layout-toggle__button${
                  filters.layout === option.value
                    ? ' layout-toggle__button--active'
                    : ''
                }`}
                type="button"
                onClick={() =>
                  applyFilters({
                    ...filters,
                    layout: option.value,
                  })
                }
                title={option.label}
                aria-label={option.label}
              >
                <span
                  className={`layout-icon layout-icon--${option.value}`}
                  aria-hidden="true"
                >
                  {option.value === DEFAULT_LAYOUT
                    ? Array.from({ length: 4 }).map((_, index) => (
                        <span key={index} />
                      ))
                    : Array.from({ length: 3 }).map((_, index) => (
                        <span key={index} />
                      ))}
                </span>
              </button>
            ))}
          </div>

          <select
            className="select-field"
            value={filters.sort}
            onChange={event =>
              applyFilters({
                ...filters,
                sort: event.target.value as typeof filters.sort,
              })
            }
            aria-label="Сортировка объявлений"
          >
            {SORT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ads-layout">
        <FiltersPanel
          selectedCategories={filters.categories}
          needsRevision={filters.needsRevision}
          onToggleCategory={handleCategoryToggle}
          onToggleNeedsRevision={nextValue =>
            applyFilters({
              ...filters,
              needsRevision: nextValue,
              page: 1,
            })
          }
          onReset={handleReset}
          isResetDisabled={isDefaultAdsSearchState(filters)}
        />

        <section className="ads-content">
          {listState.isLoading && hasResults && (
            <p className="inline-hint">Обновляем список объявлений...</p>
          )}

          {listState.error && hasResults && (
            <div className="inline-error">
              {listState.error}
              {' '}
              <button
                className="button button--secondary button--small"
                type="button"
                onClick={() => setRequestVersion(version => version + 1)}
              >
                Повторить
              </button>
            </div>
          )}

          {listState.error && !hasResults && (
            <StatusBlock
              tone="error"
              title="Не удалось загрузить объявления"
              description={listState.error}
              action={
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => setRequestVersion(version => version + 1)}
                >
                  Попробовать снова
                </button>
              }
            />
          )}

          {!listState.error && listState.isLoading && !hasResults && (
            <StatusBlock
              title="Загружаем объявления"
              description="Подбираем актуальный список и готовим карточки к показу."
            />
          )}

          {!listState.error && !listState.isLoading && !hasResults && (
            <StatusBlock
              tone="empty"
              title="По этим условиям ничего не найдено"
              description="Попробуйте изменить поисковую строку или сбросить фильтры."
              action={
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={handleReset}
                >
                  Сбросить всё
                </button>
              }
            />
          )}

          {hasResults && (
            <>
              <div className={`ad-grid${filters.layout === 'list' ? ' ad-grid--list' : ''}`}>
                {listState.items.map(item => (
                  <AdsCard
                    key={item.id}
                    item={item}
                    layout={filters.layout as LayoutMode}
                    backTarget={backTarget}
                  />
                ))}
              </div>

              <Pagination
                page={filters.page}
                totalPages={totalPages}
                onPageChange={nextPage =>
                  applyFilters({
                    ...filters,
                    page: nextPage,
                  })
                }
              />
            </>
          )}
        </section>
      </div>
    </PageFrame>
  );
};
