import type { PublicHomeDto } from '@restaurant-hub/shared';
import { pickAcrossCategories } from './public.module.js';

type Dish = PublicHomeDto['dishes'][number];

function dish(id: number, categoryName: string): Dish {
  return {
    id,
    name: `Món ${id}`,
    description: null,
    price: 10_000,
    imageUrl: null,
    categoryName,
  };
}

describe('pickAcrossCategories', () => {
  it('interleaves categories in their original order', () => {
    const dishes = [
      dish(1, 'A'),
      dish(2, 'A'),
      dish(3, 'A'),
      dish(4, 'B'),
      dish(5, 'C'),
      dish(6, 'C'),
    ];

    expect(pickAcrossCategories(dishes, 6).map((d) => d.id)).toEqual([
      1, 4, 5, 2, 6, 3,
    ]);
  });

  it('stops at the limit', () => {
    const dishes = [dish(1, 'A'), dish(2, 'B'), dish(3, 'C')];

    expect(pickAcrossCategories(dishes, 2).map((d) => d.id)).toEqual([1, 2]);
  });

  it('returns an empty list for no dishes', () => {
    expect(pickAcrossCategories([], 6)).toEqual([]);
  });
});
