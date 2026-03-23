import { describe, expect, it } from 'vitest';
import {
  formatPrice,
  getCharacteristicEntries,
  getItemMissingFields,
} from './item-utils';
import { Item } from '../types/items';

describe('item-utils', () => {
  it('formats price in rubles', () => {
    expect(formatPrice(15000)).toBe('15 000 ₽');
    expect(formatPrice(null)).toBe('Цена не указана');
  });

  it('returns missing description and params for incomplete item', () => {
    expect(
      getItemMissingFields({
        category: 'electronics',
        description: '',
        params: {
          type: 'laptop',
          brand: '',
          model: 'MacBook Pro',
        },
      }),
    ).toEqual(['Описание', 'Бренд', 'Состояние', 'Цвет']);
  });

  it('maps empty characteristic values to "Не указано"', () => {
    const item: Item = {
      id: 1,
      category: 'real_estate',
      title: 'Студия',
      description: 'Описание',
      price: 5000000,
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
      params: {
        type: 'flat',
        address: '',
        area: 25,
      },
    };

    expect(getCharacteristicEntries(item)).toEqual([
      { label: 'Тип объекта', value: 'Квартира', isMissing: false },
      { label: 'Адрес', value: 'Не указано', isMissing: true },
      { label: 'Площадь', value: '25 м²', isMissing: false },
      { label: 'Этаж', value: 'Не указано', isMissing: true },
    ]);
  });
});
