import './RevisionSummary.scss';

type RevisionSummaryProps = {
  missingFields: string[];
};

export const RevisionSummary = ({ missingFields }: RevisionSummaryProps) => {
  const isReady = missingFields.length === 0;

  return (
    <section
      className={`revision-card${
        isReady ? ' revision-card--success' : ' revision-card--warning'
      }`}
    >
      <div className="revision-card__header">
        <span className="revision-card__icon" aria-hidden="true">
          {isReady ? '✓' : '!'}
        </span>
        <h2 className="revision-card__title">
          {isReady ? 'Карточка заполнена' : 'Требуются доработки'}
        </h2>
      </div>

      <p className="revision-card__description">
        {isReady
          ? 'Объявление выглядит заполненным и готово к публикации.'
          : 'Стоит добавить ещё несколько деталей:'}
      </p>

      {!isReady && (
        <ul className="revision-list">
          {missingFields.map(field => (
            <li key={field}>{field}</li>
          ))}
        </ul>
      )}
    </section>
  );
};
