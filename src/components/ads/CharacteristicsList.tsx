import { Item } from '../../types/items';
import { getCharacteristicEntries } from '../../lib/item-utils';
import './CharacteristicsList.scss';

type CharacteristicsListProps = {
  item: Item;
};

export const CharacteristicsList = ({ item }: CharacteristicsListProps) => {
  const characteristics = getCharacteristicEntries(item);

  return (
    <section className="panel-card">
      <h2 className="detail-section-title">Характеристики</h2>
      <div className="characteristics">
        {characteristics.map(entry => (
          <div className="characteristics__item" key={entry.label}>
            <span className="characteristics__label">{entry.label}</span>
            <span
              className={`characteristics__value${
                entry.isMissing ? ' characteristics__value--muted' : ''
              }`}
            >
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
