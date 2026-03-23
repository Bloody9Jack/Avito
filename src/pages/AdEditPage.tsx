import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  fetchItem,
  getReadableErrorMessage,
  requestDescriptionSuggestion,
  requestPriceSuggestion,
  updateItem,
} from '../api/items';
import {
  CATEGORY_CONFIG,
  CATEGORY_OPTIONS,
  DESCRIPTION_LIMIT,
} from '../config/categories';
import { PageFrame } from '../components/common/PageFrame';
import { StatusBlock } from '../components/common/StatusBlock';
import {
  buildParamsForCategory,
  createFormState,
  createSuggestionPayload,
  createUpdatePayload,
  getFormMissingFields,
  getFormValidationErrors,
  ItemFormState,
  normalizeDraftFormState,
} from '../lib/forms';
import { clearItemDraft, loadItemDraft, saveItemDraft } from '../lib/drafts';
import { getBackTarget } from '../lib/item-utils';
import { RevisionSummary } from '../components/ads/RevisionSummary';
import { AiSuggestionCard } from '../components/ads/AiSuggestionCard';
import {
  DescriptionSuggestionResponse,
  ItemCategory,
  ItemWithRevision,
  PriceSuggestionResponse,
} from '../types/items';
import './AdEditPage.scss';

type EditPageState = {
  item: ItemWithRevision | null;
  formState: ItemFormState | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  saveError: string | null;
  draftRestored: boolean;
};

type SuggestionState<T> = {
  data: T | null;
  error: string | null;
  isLoading: boolean;
};

const initialSuggestionState = {
  data: null,
  error: null,
  isLoading: false,
};

export const AdEditPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const listBackTarget = getBackTarget(location.state);
  const detailBackTarget = id && Number.isFinite(Number(id)) ? `/ads/${id}` : '/ads';
  const descriptionAbortControllerRef = useRef<AbortController | null>(null);
  const priceAbortControllerRef = useRef<AbortController | null>(null);
  const saveAbortControllerRef = useRef<AbortController | null>(null);
  const [state, setState] = useState<EditPageState>({
    item: null,
    formState: null,
    isLoading: true,
    isSaving: false,
    error: null,
    saveError: null,
    draftRestored: false,
  });
  const [descriptionSuggestion, setDescriptionSuggestion] = useState<
    SuggestionState<DescriptionSuggestionResponse>
  >(initialSuggestionState);
  const [priceSuggestion, setPriceSuggestion] = useState<
    SuggestionState<PriceSuggestionResponse>
  >(initialSuggestionState);

  useEffect(() => {
    const itemId = Number(id);

    if (!Number.isFinite(itemId)) {
      setState(previousState => ({
        ...previousState,
        isLoading: false,
        error: 'Некорректный идентификатор объявления',
      }));
      return;
    }

    const abortController = new AbortController();

    setState(previousState => ({
      ...previousState,
      item: null,
      formState: null,
      isLoading: true,
      error: null,
      saveError: null,
      draftRestored: false,
    }));
    setDescriptionSuggestion(initialSuggestionState);
    setPriceSuggestion(initialSuggestionState);

    fetchItem(itemId, abortController.signal)
      .then(item => {
        const baseFormState = createFormState(item);
        const restoredDraft = normalizeDraftFormState(
          loadItemDraft(item.id),
          item.category,
        );

        setState({
          item,
          formState: restoredDraft ?? baseFormState,
          isLoading: false,
          isSaving: false,
          error: null,
          saveError: null,
          draftRestored: Boolean(restoredDraft),
        });
      })
      .catch(error => {
        if (abortController.signal.aborted) {
          return;
        }

        setState(previousState => ({
          ...previousState,
          item: null,
          formState: null,
          isLoading: false,
          error: getReadableErrorMessage(error),
        }));
      });

    return () => {
      abortController.abort();
    };
  }, [id]);

  useEffect(() => {
    return () => {
      descriptionAbortControllerRef.current?.abort();
      priceAbortControllerRef.current?.abort();
      saveAbortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!state.item || !state.formState) {
      return;
    }

    saveItemDraft(state.item.id, state.formState);
  }, [state.formState, state.item]);

  const runDescriptionSuggestion = async () => {
    if (!state.formState) {
      return;
    }

    if (!state.formState.title.trim()) {
      setDescriptionSuggestion({
        data: null,
        error: 'Сначала укажите название объявления.',
        isLoading: false,
      });
      return;
    }

    setDescriptionSuggestion({
      data: null,
      error: null,
      isLoading: true,
    });

    descriptionAbortControllerRef.current?.abort();
    const abortController = new AbortController();
    descriptionAbortControllerRef.current = abortController;

    try {
      const response = await requestDescriptionSuggestion(
        createSuggestionPayload(state.formState),
        abortController.signal,
      );

      setDescriptionSuggestion({
        data: response,
        error: null,
        isLoading: false,
      });
    } catch (error) {
      if (abortController.signal.aborted) {
        return;
      }

      setDescriptionSuggestion({
        data: null,
        error: getReadableErrorMessage(error),
        isLoading: false,
      });
    } finally {
      if (descriptionAbortControllerRef.current === abortController) {
        descriptionAbortControllerRef.current = null;
      }
    }
  };

  const runPriceSuggestion = async () => {
    if (!state.formState) {
      return;
    }

    if (!state.formState.title.trim()) {
      setPriceSuggestion({
        data: null,
        error: 'Сначала укажите название объявления.',
        isLoading: false,
      });
      return;
    }

    setPriceSuggestion({
      data: null,
      error: null,
      isLoading: true,
    });

    priceAbortControllerRef.current?.abort();
    const abortController = new AbortController();
    priceAbortControllerRef.current = abortController;

    try {
      const response = await requestPriceSuggestion(
        createSuggestionPayload(state.formState),
        abortController.signal,
      );

      setPriceSuggestion({
        data: response,
        error: null,
        isLoading: false,
      });
    } catch (error) {
      if (abortController.signal.aborted) {
        return;
      }

      setPriceSuggestion({
        data: null,
        error: getReadableErrorMessage(error),
        isLoading: false,
      });
    } finally {
      if (priceAbortControllerRef.current === abortController) {
        priceAbortControllerRef.current = null;
      }
    }
  };

  const updateFormState = (updater: (previousState: ItemFormState) => ItemFormState) => {
    setState(previousState => {
      if (!previousState.formState) {
        return previousState;
      }

      return {
        ...previousState,
        formState: updater(previousState.formState),
        saveError: null,
      };
    });
  };

  const handleCancel = () => {
    navigate(detailBackTarget, {
      state: { from: listBackTarget },
    });
  };

  const handleDraftReset = () => {
    if (!state.item) {
      return;
    }

    clearItemDraft(state.item.id);

    setState(previousState => ({
      ...previousState,
      formState: createFormState(state.item as ItemWithRevision),
      draftRestored: false,
      saveError: null,
    }));
  };

  const handleSave = async () => {
    if (!state.item || !state.formState) {
      return;
    }

    const validationErrors = getFormValidationErrors(state.formState);

    if (Object.keys(validationErrors).length > 0) {
      setState(previousState => ({
        ...previousState,
        saveError: 'Исправьте ошибки в обязательных полях перед сохранением.',
      }));
      return;
    }

    saveAbortControllerRef.current?.abort();
    const abortController = new AbortController();
    saveAbortControllerRef.current = abortController;

    try {
      setState(previousState => ({
        ...previousState,
        isSaving: true,
        saveError: null,
      }));

      await updateItem(
        state.item.id,
        createUpdatePayload(state.formState),
        abortController.signal,
      );

      clearItemDraft(state.item.id);
      navigate(detailBackTarget, {
        replace: true,
        state: { from: listBackTarget },
      });
    } catch (error) {
      if (abortController.signal.aborted) {
        return;
      }

      setState(previousState => ({
        ...previousState,
        isSaving: false,
        saveError: getReadableErrorMessage(error),
      }));
    } finally {
      if (saveAbortControllerRef.current === abortController) {
        saveAbortControllerRef.current = null;
      }
    }
  };

  if (state.isLoading) {
    return (
      <PageFrame compact>
        <StatusBlock
          title="Подготавливаем редактирование"
          description="Загружаем текущее объявление и ваши последние изменения."
        />
      </PageFrame>
    );
  }

  if (state.error || !state.formState || !state.item) {
    return (
      <PageFrame compact>
        <StatusBlock
          tone="error"
          title="Не удалось открыть форму редактирования"
          description={state.error ?? 'Объявление не найдено'}
          action={
            <Link className="button button--secondary" to={listBackTarget}>
              Вернуться назад
            </Link>
          }
        />
      </PageFrame>
    );
  }

  const formState = state.formState;
  const currentCategory = formState.category;
  const currentFields = CATEGORY_CONFIG[currentCategory].fields;
  const validationErrors = getFormValidationErrors(formState);
  const missingFields = getFormMissingFields(formState);

  return (
    <PageFrame className="page-surface--edit">
      <header className="page-topbar edit-topbar">
        <div className="page-topbar__meta">
          <Link className="back-link" to={detailBackTarget} state={{ from: listBackTarget }}>
            ← К просмотру объявления
          </Link>
          <h1 className="page-title">Редактирование объявления</h1>
          <p className="page-subtitle">
            Изменения сохраняются автоматически, поэтому к ним можно вернуться позже.
          </p>
        </div>
      </header>

      <section className="edit-layout">
        <div className="edit-layout__grid">
          <div className="edit-card">
            <section className="field-group field-group--meta">
              <div className="field">
                <label className="field__label" htmlFor="category">
                  <span>Категория</span>
                  <span className="field__required">*</span>
                </label>
                <select
                  id="category"
                  value={formState.category}
                  onChange={event => {
                    const nextCategory = event.target.value as ItemCategory;

                    updateFormState(previousState => ({
                      ...previousState,
                      category: nextCategory,
                      params: buildParamsForCategory(
                        nextCategory,
                        previousState.params,
                      ),
                    }));
                  }}
                >
                  {CATEGORY_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="title">
                  <span>Название</span>
                  <span className="field__required">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  value={formState.title}
                  onChange={event =>
                    updateFormState(previousState => ({
                      ...previousState,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Например, MacBook Pro 16”"
                />
                {validationErrors.title && (
                  <span className="field__error">{validationErrors.title}</span>
                )}
              </div>

              <div className="field">
                <label className="field__label" htmlFor="price">
                  <span>Цена</span>
                  <span className="field__required">*</span>
                </label>
                <input
                  id="price"
                  type="number"
                  min="0"
                  value={formState.price}
                  onChange={event =>
                    updateFormState(previousState => ({
                      ...previousState,
                      price: event.target.value,
                    }))
                  }
                  placeholder="Например, 120000"
                />
                {validationErrors.price && (
                  <span className="field__error">{validationErrors.price}</span>
                )}
              </div>
            </section>

            <section className="field-group field-group--block">
              <div className="section-copy">
                <h2 className="section-title">Характеристики</h2>
                <p className="section-caption">
                  Чем подробнее заполнена карточка, тем понятнее объявление для покупателя.
                </p>
              </div>

              <div className="field-group field-group--two">
                {currentFields.map(field => (
                  <div className="field" key={field.key}>
                    <label className="field__label" htmlFor={field.key}>
                      <span>{field.label}</span>
                    </label>

                    {field.kind === 'select' ? (
                      <select
                        id={field.key}
                        value={formState.params[field.key] ?? ''}
                        onChange={event =>
                          updateFormState(previousState => ({
                            ...previousState,
                            params: {
                              ...previousState.params,
                              [field.key]: event.target.value,
                            },
                          }))
                        }
                      >
                        <option value="">{field.placeholder}</option>
                        {field.options?.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={field.key}
                        type={field.kind === 'number' ? 'number' : 'text'}
                        value={formState.params[field.key] ?? ''}
                        onChange={event =>
                          updateFormState(previousState => ({
                            ...previousState,
                            params: {
                              ...previousState.params,
                              [field.key]: event.target.value,
                            },
                          }))
                        }
                        placeholder={field.placeholder}
                      />
                    )}

                    {field.unit && (
                      <span className="field__hint">Единица измерения: {field.unit}</span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="field-group field-group--description">
              <div className="form-meta">
                <div>
                  <h2 className="section-title">Описание</h2>
                  <p className="section-caption">
                    Помощник может подготовить новый текст или улучшить уже готовое описание.
                  </p>
                </div>
                <span className="form-meta__counter">
                  {formState.description.length} / {DESCRIPTION_LIMIT}
                </span>
              </div>

              <div className="field">
                <textarea
                  value={formState.description}
                  maxLength={DESCRIPTION_LIMIT}
                  onChange={event =>
                    updateFormState(previousState => ({
                      ...previousState,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Подробно опишите состояние, комплект, преимущества и особенности объявления"
                />
                {validationErrors.description && (
                  <span className="field__error">{validationErrors.description}</span>
                )}
              </div>

              <div className="form-actions">
                <button
                  className="button button--warning"
                  type="button"
                  onClick={runDescriptionSuggestion}
                  disabled={descriptionSuggestion.isLoading}
                >
                  {formState.description.trim()
                    ? 'Улучшить описание'
                    : 'Придумать описание'}
                </button>
              </div>
            </section>

            {state.saveError && <div className="inline-error">{state.saveError}</div>}

            <div className="form-actions form-actions--footer">
              <button
                className="button"
                type="button"
                onClick={handleSave}
                disabled={state.isSaving}
              >
                {state.isSaving ? 'Сохранение...' : 'Сохранить'}
              </button>

              <button
                className="button button--secondary"
                type="button"
                onClick={handleCancel}
                disabled={state.isSaving}
              >
                Отменить
              </button>
            </div>
          </div>

          <aside className="summary-stack">
            <RevisionSummary missingFields={missingFields} />

            <AiSuggestionCard
              title={formState.description.trim() ? 'Помочь с описанием' : 'Подготовить описание'}
              description="Помощник посмотрит на объявление и предложит текст, который можно сразу использовать."
              actionLabel={
                formState.description.trim()
                  ? 'Улучшить описание'
                  : 'Придумать описание'
              }
              isLoading={descriptionSuggestion.isLoading}
              error={descriptionSuggestion.error}
              onRequest={runDescriptionSuggestion}
              result={
                descriptionSuggestion.data ? (
                  <>
                    <p className="ai-card__label">Предложенный текст</p>
                    <p className="ai-card__content">
                      {descriptionSuggestion.data.suggestion}
                    </p>
                  </>
                ) : undefined
              }
              actions={
                descriptionSuggestion.data ? (
                  <button
                    className="button button--small"
                    type="button"
                    onClick={() =>
                      updateFormState(previousState => ({
                        ...previousState,
                        description: descriptionSuggestion.data?.suggestion ?? previousState.description,
                      }))
                    }
                  >
                    Применить описание
                  </button>
                ) : undefined
              }
            />

            <AiSuggestionCard
              title="Подсказка по цене"
              description="Помощник подберёт ориентир по цене на основе категории, названия и характеристик."
              actionLabel="Подобрать цену"
              isLoading={priceSuggestion.isLoading}
              error={priceSuggestion.error}
              onRequest={runPriceSuggestion}
              result={
                priceSuggestion.data ? (
                  <>
                    <p className="ai-card__label">Рекомендованная цена</p>
                    <p className="ai-card__price">
                      {priceSuggestion.data.suggestedPrice.toLocaleString('ru-RU')} ₽
                    </p>
                    <p className="ai-card__reasoning">
                      {priceSuggestion.data.reasoning}
                    </p>
                  </>
                ) : undefined
              }
              actions={
                priceSuggestion.data ? (
                  <button
                    className="button button--small"
                    type="button"
                    onClick={() =>
                      updateFormState(previousState => ({
                        ...previousState,
                        price: String(
                          priceSuggestion.data?.suggestedPrice ?? previousState.price,
                        ),
                      }))
                    }
                  >
                    Применить цену
                  </button>
                ) : undefined
              }
            />

            <section className="summary-card summary-card--draft">
              <h2 className="summary-card__title">Черновик</h2>
              <p className="summary-card__text">
                {state.draftRestored
                  ? 'Мы восстановили последние сохранённые изменения для этого объявления.'
                  : 'Изменения сохраняются автоматически, поэтому к редактированию можно вернуться позже.'}
              </p>
              <div className="summary-card__actions">
                <button
                  className="button button--secondary button--small"
                  type="button"
                  onClick={handleDraftReset}
                >
                  Сбросить черновик
                </button>
              </div>
            </section>
          </aside>
        </div>
      </section>
    </PageFrame>
  );
};
