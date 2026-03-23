import './PlaceholderImage.scss';

type PlaceholderImageProps = {
  title: string;
  compact?: boolean;
};

export const PlaceholderImage = ({
  title,
  compact = false,
}: PlaceholderImageProps) => {
  return (
    <div
      className={`placeholder-image${compact ? ' placeholder-image--compact' : ''}`}
      role="img"
      aria-label={`Изображение объявления: ${title}`}
    >
      <div className="placeholder-image__icon" aria-hidden="true">
        <svg viewBox="0 0 176 128" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect
            x="17"
            y="18"
            width="142"
            height="92"
            stroke="currentColor"
            strokeWidth="5"
          />
          <circle cx="38" cy="39" r="10" fill="currentColor" />
          <path
            d="M29 89L55 61L72 82L110 44L146 89H29Z"
            fill="currentColor"
          />
        </svg>
      </div>
    </div>
  );
};
