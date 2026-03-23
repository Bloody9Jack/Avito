import { ReactNode } from 'react';
import './AiSuggestionCard.scss';

type AiSuggestionCardProps = {
  title: string;
  description: string;
  actionLabel: string;
  isLoading: boolean;
  error: string | null;
  onRequest: () => void;
  result?: ReactNode;
  actions?: ReactNode;
};

export const AiSuggestionCard = ({
  title,
  description,
  actionLabel,
  isLoading,
  error,
  onRequest,
  result,
  actions,
}: AiSuggestionCardProps) => {
  return (
    <section className="ai-card">
      <div className="ai-card__header">
        <div className="ai-card__copy">
          <h2 className="ai-card__title">{title}</h2>
          <p className="ai-card__description">{description}</p>
        </div>

        <button
          className="button button--secondary button--small ai-card__button"
          type="button"
          onClick={onRequest}
          disabled={isLoading}
        >
          {isLoading ? 'Подбираем вариант...' : actionLabel}
        </button>
      </div>

      {error && <div className="ai-card__error">{error}</div>}

      {result && <div className="ai-card__result">{result}</div>}

      {actions && <div className="ai-card__actions">{actions}</div>}
    </section>
  );
};
