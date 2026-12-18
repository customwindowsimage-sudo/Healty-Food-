export type DietType = 'veg' | 'non-veg';

export type DietFilter = 'all' | DietType;

export type CategoryId =
  | 'vegetables'
  | 'fruits'
  | 'nuts'
  | 'millets'
  | 'meat'
  | 'egg'
  | 'gut-care';

export interface FoodCategory {
  id: CategoryId;
  name: string;
  dietType: DietType;
  description: string;
  order: number;
}

export interface FoodItem {
  id: string;
  name: string;
  categoryId: CategoryId;
  dietType: DietType;
  serving: string;
  benefit: string;
  tag?: string;
  ingredients?: string[];
  preparation?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface PlateSelection {
  foodId: string;
  quantity: number;
  mealSlot: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
  updatedAt: string;
}

export interface NewFoodInput {
  name: string;
  categoryId: CategoryId;
  dietType: DietType;
  serving?: string;
  benefit?: string;
  imageUrl?: string;
}
