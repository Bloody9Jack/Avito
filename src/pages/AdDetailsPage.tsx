import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { fetchItem, getReadableErrorMessage } from '../api/items';
import { CharacteristicsList } from '../components/ads/CharacteristicsList';
import { RevisionSummary } from '../components/ads/RevisionSummary';
import { PageFrame } from '../components/common/PageFrame';
import { PlaceholderImage } from '../components/common/PlaceholderImage';
import { StatusBlock } from '../components/common/StatusBlock';
import {
  formatDateTime,
  formatPrice,
  getBackTarget,
  getItemMissingFields,
} from '../lib/item-utils';
import { ItemWithRevision } from '../types/items';
import './AdDetailsPage.scss';

type ItemDetailsState = {
  item: ItemWithRevision | null;
  isLoading: boolean;
  error: string | null;
};

export const AdDetailsPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const backTarget = getBackTarget(location.state);
  const slidesCount = 4;
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [state, setState] = useState<ItemDetailsState>({
    item: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    setActiveSlideIndex(0);
    setIsLightboxOpen(false);
  }, [id]);

  useEffect(() => {
    const itemId = Number(id);

    if (!Number.isFinite(itemId)) {
      setState({
        item: null,
        isLoading: false,
        error: 'Некорректный идентификатор объявления',
      });
      return;
    }

    const abortController = new AbortController();

    setState({
      item: null,
      isLoading: true,
      error: null,
    });

    fetchItem(itemId, abortController.signal)
      .then(item => {
        setState({
          item,
          isLoading: false,
          error: null,
        });
      })
      .catch(error => {
        if (abortController.signal.aborted) {
          return;
        }

        setState({
          item: null,
          isLoading: false,
          error: getReadableErrorMessage(error),
        });
      });

    return () => {
      abortController.abort();
    };
  }, [id]);

  useEffect(() => {
    if (!isLightboxOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLightboxOpen(false);
      }

      if (event.key === 'ArrowLeft') {
        setActiveSlideIndex(currentIndex => (currentIndex - 1 + slidesCount) % slidesCount);
      }

      if (event.key === 'ArrowRight') {
        setActiveSlideIndex(currentIndex => (currentIndex + 1) % slidesCount);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen, slidesCount]);

  if (state.isLoading) {
    return (
      <PageFrame compact>
        <StatusBlock
          title="Открываем объявление"
          description="Собираем описание, характеристики и основные детали."
        />
      </PageFrame>
    );
  }

  if (state.error || !state.item) {
    return (
      <PageFrame compact>
        <StatusBlock
          tone="error"
          title="Не удалось открыть объявление"
          description={state.error ?? 'Карточка не найдена'}
          action={
            <Link className="button button--secondary" to={backTarget}>
              Вернуться к списку
            </Link>
          }
        />
      </PageFrame>
    );
  }

  const item = state.item;
  const wasUpdated =
    new Date(item.updatedAt).valueOf() > new Date(item.createdAt).valueOf();
  const missingFields = getItemMissingFields({
    category: item.category,
    description: item.description,
    params: item.params as Record<string, unknown>,
  });
  const gallerySlides = Array.from({ length: slidesCount }, (_, index) => ({
    id: `${item.id}-${index + 1}`,
    title: `${item.title} — фото ${index + 1}`,
  }));
  const activeSlide = gallerySlides[activeSlideIndex] ?? gallerySlides[0];

  const changeSlide = (nextIndex: number) => {
    setActiveSlideIndex((nextIndex + slidesCount) % slidesCount);
  };

  return (
    <>
      <PageFrame className="page-surface--details">
        <header className="page-topbar detail-header">
          <div className="detail-header__main">
            <Link className="back-link detail-back-link" to={backTarget}>
              ← Ко всем объявлениям
            </Link>

            <h1 className="page-title">{item.title}</h1>

          <Link
            className="button detail-edit-button"
            to={`/ads/${item.id}/edit`}
            state={{ from: backTarget }}
            >
              <span>Редактировать</span>
              <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M13.667 3.667C14.4034 2.93066 15.5976 2.93066 16.334 3.667C17.0703 4.40334 17.0703 5.59763 16.334 6.33397L8.08398 14.584L4.33398 15.667L5.41699 11.917L13.667 3.667Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11.667 5.667L14.334 8.334"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>

          <div className="detail-header__summary">
            <p className="detail-info__price">{formatPrice(item.price)}</p>
            <div className="detail-header__meta">
              <p>
                <span>Опубликовано:</span> {formatDateTime(item.createdAt)}
              </p>
              {wasUpdated && (
                <p>
                  <span>Обновлено:</span> {formatDateTime(item.updatedAt)}
                </p>
              )}
            </div>
          </div>
        </header>

        <section className="detail-layout">
          <div className="detail-hero">
            <div className="detail-gallery" aria-label="Галерея объявления">
              <button
                className="detail-gallery__stage-button"
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                aria-label={`Открыть изображение ${activeSlideIndex + 1} из ${slidesCount}`}
              >
                <div className="detail-gallery__stage">
                  <PlaceholderImage title={activeSlide.title} />
                </div>
              </button>

              <div className="detail-gallery__thumbs">
                {gallerySlides.map((slide, index) => (
                  <button
                    key={slide.id}
                    className={`detail-gallery__thumb${
                      index === activeSlideIndex ? ' detail-gallery__thumb--active' : ''
                    }`}
                    type="button"
                    onClick={() => setActiveSlideIndex(index)}
                    aria-label={`Показать изображение ${index + 1}`}
                    aria-pressed={index === activeSlideIndex}
                  >
                    <PlaceholderImage title={slide.title} compact />
                  </button>
                ))}
              </div>
            </div>

            <div className="detail-info">
              <RevisionSummary missingFields={missingFields} />
              <CharacteristicsList item={item} />
            </div>
          </div>

          <section className="description-card">
            <h2 className="detail-section-title">Описание</h2>
            <p
              className={`description-card__text${
                item.description ? '' : ' description-card__text--empty'
              }`}
            >
              {item.description?.trim() ||
                'Описание пока отсутствует. Его можно добавить на странице редактирования.'}
            </p>
          </section>
        </section>
      </PageFrame>

      {isLightboxOpen && (
        <div
          className="detail-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Просмотр изображений"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div
            className="detail-lightbox__content"
            onClick={event => event.stopPropagation()}
          >
            <div className="detail-lightbox__topbar">
              <p className="detail-lightbox__counter">
                {activeSlideIndex + 1} / {slidesCount}
              </p>

              <button
                className="detail-lightbox__close"
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                aria-label="Закрыть просмотр"
              >
                ×
              </button>
            </div>

            <div className="detail-lightbox__viewer">
              <button
                className="detail-lightbox__nav detail-lightbox__nav--prev"
                type="button"
                onClick={() => changeSlide(activeSlideIndex - 1)}
                aria-label="Предыдущее изображение"
              >
                ‹
              </button>

              <div className="detail-lightbox__slide">
                <PlaceholderImage title={activeSlide.title} />
              </div>

              <button
                className="detail-lightbox__nav detail-lightbox__nav--next"
                type="button"
                onClick={() => changeSlide(activeSlideIndex + 1)}
                aria-label="Следующее изображение"
              >
                ›
              </button>
            </div>

            <div className="detail-lightbox__thumbs">
              {gallerySlides.map((slide, index) => (
                <button
                  key={slide.id}
                  className={`detail-lightbox__thumb${
                    index === activeSlideIndex ? ' detail-lightbox__thumb--active' : ''
                  }`}
                  type="button"
                  onClick={() => setActiveSlideIndex(index)}
                  aria-label={`Переключиться на изображение ${index + 1}`}
                  aria-pressed={index === activeSlideIndex}
                >
                  <PlaceholderImage title={slide.title} compact />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
