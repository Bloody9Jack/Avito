import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ADS_SEARCH_STATE,
  buildAdsListSearchParams,
  parseAdsListSearchParams,
} from './list-query';

describe('list-query', () => {
  it('parses categories, sort, layout and needsRevision from URL params', () => {
    const params = new URLSearchParams(
      'q=macbook&page=3&categories=electronics,auto&needsRevision=1&sort=title:asc&layout=list',
    );

    expect(parseAdsListSearchParams(params)).toEqual({
      q: 'macbook',
      page: 3,
      categories: ['electronics', 'auto'],
      needsRevision: true,
      sort: 'title:asc',
      layout: 'list',
    });
  });

  it('builds compact query params and omits default values', () => {
    const params = buildAdsListSearchParams({
      ...DEFAULT_ADS_SEARCH_STATE,
      q: 'studio',
      categories: ['real_estate'],
      page: 2,
      needsRevision: true,
    });

    expect(params.toString()).toBe(
      'q=studio&page=2&categories=real_estate&needsRevision=1',
    );
  });
});
