import type { ParentMenuMeal } from './types';

export const mockParentMenu: ParentMenuMeal[] = [
  {
    id: 'meal-demo-1',
    mealType: 'Nonushta',
    dishName: 'Sutli suli bo‘tqasi va sariyog‘',
    description: 'Issiq suli bo‘tqasi, pishloqli buterbrod va shirin choy',
    calories: '320 kkal',
    time: '08:30',
    ingredients: [
      { name: 'Suli yormasi', amountPerChild: 0.06, unit: 'kg' },
      { name: 'Sut', amountPerChild: 0.15, unit: 'litr' },
    ],
  },
  {
    id: 'meal-demo-2',
    mealType: 'Tushlik',
    dishName: 'Frikadelkali sho‘rva va grechka',
    description: 'Mol go‘shtidan frikadelka, grechka palovi va yangi sabzavot salati',
    calories: '540 kkal',
    time: '12:30',
    ingredients: [
      { name: 'Mol go‘shti', amountPerChild: 0.08, unit: 'kg' },
      { name: 'Grechka', amountPerChild: 0.07, unit: 'kg' },
      { name: 'Piyoz', amountPerChild: 0.02, unit: 'kg' },
    ],
  },
  {
    id: 'meal-demo-3',
    mealType: 'Kechki ovqat',
    dishName: 'Tovuq go‘shtli sabzavot ragusi',
    description: 'Yengil hazm bo‘ladigan sabzavotli taom va mevali kompot',
    calories: '380 kkal',
    time: '17:00',
    ingredients: [
      { name: 'Tovuq filesi', amountPerChild: 0.07, unit: 'kg' },
      { name: 'Kartoshka', amountPerChild: 0.1, unit: 'kg' },
    ],
  },
];
