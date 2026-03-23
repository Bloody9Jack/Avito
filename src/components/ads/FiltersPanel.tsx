import { useState } from 'react';
import { CATEGORY_OPTIONS } from '../../config/categories';
import { ItemCategory } from '../../types/items';
import './FiltersPanel.scss';

type FiltersPanelProps = {
  selectedCategories: ItemCategory[];
  needsRevision: boolean;
  onToggleCategory: (category: ItemCategory) => void;
  onToggleNeedsRevision: (nextValue: boolean) => void;
  onReset: () => void;
  isResetDisabled: boolean;
};

export const FiltersPanel = ({
  selectedCategories,
  needsRevision,
  onToggleCategory,
  onToggleNeedsRevision,
  onReset,
  isResetDisabled,
}: FiltersPanelProps) => {
  const [isCategoryOpen, setIsCategoryOpen] = useState(true);

  return (
    <aside className="filters-panel">
      <section className="filters-panel__card">
        <h2 className="filters-panel__title">Фильтры</h2>

        <section className="filters-panel__section">
          <button
            className="filters-panel__section-toggle"
            type="button"
            aria-expanded={isCategoryOpen}
            aria-controls="filters-panel-categories"
            onClick={() => setIsCategoryOpen(previousState => !previousState)}
          >
            <span className="filters-panel__section-title">Категория</span>
            <span
              className={`filters-panel__section-caret${
                isCategoryOpen ? ' filters-panel__section-caret--open' : ''
              }`}
              aria-hidden="true"
            >
              <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M3.333 10L8 5.333L12.667 10"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>

          {isCategoryOpen && (
            <div className="checkbox-list" id="filters-panel-categories">
              {CATEGORY_OPTIONS.map(option => (
                <div className="checkbox" key={option.value}>
                  <input
                    className="checkbox__input"
                    type="checkbox"
                    checked={selectedCategories.includes(option.value)}
                    onChange={() => onToggleCategory(option.value)}
                    aria-label={option.label}
                  />
                  <span className="checkbox__label">{option.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="filters-panel__section filters-panel__section--separated">
          <div className="filters-panel__switch-row">
            <h3 className="filters-panel__section-title filters-panel__section-title--compact">
              Только требующие доработок
            </h3>

            <label className="toggle-switch" aria-label="Показывать только проблемные карточки">
              <input
                type="checkbox"
                checked={needsRevision}
                onChange={event => onToggleNeedsRevision(event.target.checked)}
              />
              <span className="toggle-switch__control" aria-hidden="true">
                <span className="toggle-switch__thumb" />
              </span>
            </label>
          </div>
        </section>
      </section>

      <button
        className="button button--secondary filters-panel__reset"
        type="button"
        onClick={onReset}
        disabled={isResetDisabled}
      >
        Сбросить фильтры
      </button>
    </aside>
  );
};
