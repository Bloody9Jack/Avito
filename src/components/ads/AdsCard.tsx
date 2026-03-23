import { Link } from 'react-router-dom';
import { LayoutMode, ListItem } from '../../types/items';
import { formatPrice, getCategoryLabel } from '../../lib/item-utils';
import { PlaceholderImage } from '../common/PlaceholderImage';
import './AdsCard.scss';

type AdsCardProps = {
  item: ListItem;
  layout: LayoutMode;
  backTarget: string;
};

export const AdsCard = ({ item, layout, backTarget }: AdsCardProps) => {
  return (
    <Link
      className={`ad-card${layout === 'list' ? ' ad-card--list' : ''}`}
      to={`/ads/${item.id}`}
      state={{ from: backTarget }}
    >
      <PlaceholderImage title={item.title} compact />

      <div className="ad-card__content">
        <div className="chip-row ad-card__chips">
          <span className="chip">{getCategoryLabel(item.category)}</span>
        </div>

        <h2 className="ad-card__title">{item.title}</h2>
        <p className="ad-card__price">{formatPrice(item.price)}</p>
        {item.needsRevision && (
          <p className="ad-card__note">
            <span aria-hidden="true">•</span>
            Требует доработок
          </p>
        )}
      </div>
    </Link>
  );
};
