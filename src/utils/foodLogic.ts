import type {
  CategoryId,
  DietFilter,
  DietType,
  FoodCategory,
  FoodItem,
  NewFoodInput,
  PlateSelection,
} from '../types/food.ts';

export const HERO_BANNER_IMAGE =
  '/src/assets/images/healthy_food_banner_1797570258594.jpg';

export const DEFAULT_CATEGORIES: FoodCategory[] = [
  {
    id: 'vegetables',
    name: 'Vegetables',
    dietType: 'veg',
    description: 'Leafy greens, roots, and daily garden produce',
    order: 1,
  },
  {
    id: 'fruits',
    name: 'Fruits',
    dietType: 'veg',
    description: 'Whole seasonal fruits for hydration and fiber',
    order: 2,
  },
  {
    id: 'nuts',
    name: 'Nuts',
    dietType: 'veg',
    description: 'Heart-healthy fats, seeds, and roasted kernels',
    order: 3,
  },
  {
    id: 'millets',
    name: 'Millets',
    dietType: 'veg',
    description: 'Nutrient-dense ancient grains and whole seeds',
    order: 4,
  },
  {
    id: 'meat',
    name: 'Meat',
    dietType: 'non-veg',
    description: 'Lean poultry, fish, and fresh protein cuts',
    order: 5,
  },
  {
    id: 'egg',
    name: 'Egg',
    dietType: 'non-veg',
    description: 'Whole eggs, whites, and clean protein prep',
    order: 6,
  },
];

export const SEED_FRUIT_ITEMS: FoodItem[] = [
  {
    id: 'fruit-banana',
    name: 'Banana',
    categoryId: 'fruits',
    dietType: 'veg',
    serving: '1 medium banana',
    benefit: 'Potassium and steady morning energy',
    imageUrl: '/src/assets/images/fruit_banana_1797570256526.jpg',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fruit-papaya',
    name: 'Papaya',
    categoryId: 'fruits',
    dietType: 'veg',
    serving: '1 cup fresh cubes',
    benefit: 'Digestive papain enzymes and vitamin C',
    imageUrl: '/src/assets/images/fruit_papaya_1797570256843.jpg',
    createdAt: '2026-01-01T00:00:01.000Z',
  },
  {
    id: 'fruit-watermelon',
    name: 'Watermelon',
    categoryId: 'fruits',
    dietType: 'veg',
    serving: '2 fresh wedges',
    benefit: 'Natural hydration and lycopene',
    imageUrl: '/src/assets/images/fruit_watermelon_1797570254563.jpg',
    createdAt: '2026-01-01T00:00:02.000Z',
  },
  {
    id: 'fruit-muskmelon',
    name: 'Muskmelon',
    categoryId: 'fruits',
    dietType: 'veg',
    serving: '1 cup sliced',
    benefit: 'Beta-carotene and cooling electrolytes',
    imageUrl: '/src/assets/images/fruit_muskmelon_1797570257782.jpg',
    createdAt: '2026-01-01T00:00:03.000Z',
  },
  {
    id: 'fruit-guava',
    name: 'Guava',
    categoryId: 'fruits',
    dietType: 'veg',
    serving: '1 whole fruit',
    benefit: 'High dietary fiber and vitamin C',
    imageUrl: '/src/assets/images/fruit_guava_1797570257652.jpg',
    createdAt: '2026-01-01T00:00:04.000Z',
  },
];

export const VALID_CATEGORY_IDS: CategoryId[] = DEFAULT_CATEGORIES.map((c) => c.id);

export function filterCategoriesByDiet(
  categories: FoodCategory[],
  dietFilter: DietFilter,
): FoodCategory[] {
  const sorted = [...categories].sort((a, b) => a.order - b.order);
  if (dietFilter === 'all') return sorted;
  return sorted.filter((cat) => cat.dietType === dietFilter);
}

export function filterFoods(
  items: FoodItem[],
  options: {
    categoryId?: CategoryId | 'all';
    dietFilter?: DietFilter;
    search?: string;
  },
): FoodItem[] {
  const query = (options.search ?? '').trim().toLowerCase();
  return items.filter((item) => {
    if (options.categoryId && options.categoryId !== 'all' && item.categoryId !== options.categoryId) {
      return false;
    }
    if (options.dietFilter && options.dietFilter !== 'all' && item.dietType !== options.dietFilter) {
      return false;
    }
    if (query) {
      const matchesName = item.name.toLowerCase().includes(query);
      const matchesBenefit = item.benefit.toLowerCase().includes(query);
      const matchesServing = item.serving.toLowerCase().includes(query);
      if (!matchesName && !matchesBenefit && !matchesServing) return false;
    }
    return true;
  });
}

export function countFoodsByCategory(items: FoodItem[]): Record<CategoryId, number> {
  const counts: Record<CategoryId, number> = {
    vegetables: 0,
    fruits: 0,
    nuts: 0,
    millets: 0,
    meat: 0,
    egg: 0,
  };
  for (const item of items) {
    if (item.categoryId in counts) {
      counts[item.categoryId] += 1;
    }
  }
  return counts;
}

export function sanitizeImageUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function validateNewFoodInput(
  input: Partial<NewFoodInput>,
): { valid: true; normalized: NewFoodInput } | { valid: false; error: string } {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < 2 || name.length > 60) {
    return { valid: false, error: 'Food name must be between 2 and 60 characters.' };
  }

  const categoryId = input.categoryId;
  if (!categoryId || !VALID_CATEGORY_IDS.includes(categoryId)) {
    return { valid: false, error: 'Please select a valid category.' };
  }

  const dietType: DietType =
    input.dietType === 'veg' || input.dietType === 'non-veg'
      ? input.dietType
      : categoryId === 'meat' || categoryId === 'egg'
        ? 'non-veg'
        : 'veg';

  const servingRaw = typeof input.serving === 'string' ? input.serving.trim() : '';
  const benefitRaw = typeof input.benefit === 'string' ? input.benefit.trim() : '';

  if (servingRaw.length > 80) {
    return { valid: false, error: 'Serving note must be 80 characters or fewer.' };
  }
  if (benefitRaw.length > 140) {
    return { valid: false, error: 'Nutrition note must be 140 characters or fewer.' };
  }

  const imageUrl = sanitizeImageUrl(input.imageUrl);
  if (input.imageUrl && input.imageUrl.trim() && !imageUrl) {
    return { valid: false, error: 'Image URL must use https:// or http://.' };
  }

  return {
    valid: true,
    normalized: {
      name,
      categoryId,
      dietType,
      serving: servingRaw || '1 serving',
      benefit: benefitRaw || 'Fresh whole-food choice',
      ...(imageUrl ? { imageUrl } : {}),
    },
  };
}

export function summarizePlate(
  selections: PlateSelection[],
  foods: FoodItem[],
): {
  totalServings: number;
  vegCount: number;
  nonVegCount: number;
  resolvedItems: Array<{ selection: PlateSelection; food: FoodItem }>;
} {
  const byId = new Map<string, FoodItem>(foods.map((f) => [f.id, f]));
  const resolvedItems: Array<{ selection: PlateSelection; food: FoodItem }> = [];
  let totalServings = 0;
  let vegCount = 0;
  let nonVegCount = 0;

  for (const selection of selections) {
    const food = byId.get(selection.foodId);
    if (!food || selection.quantity <= 0) continue;
    resolvedItems.push({ selection, food });
    totalServings += selection.quantity;
    if (food.dietType === 'veg') vegCount += selection.quantity;
    else nonVegCount += selection.quantity;
  }

  return { totalServings, vegCount, nonVegCount, resolvedItems };
}

export const MEAL_SLOTS: PlateSelection['mealSlot'][] = [
  'Breakfast',
  'Lunch',
  'Snack',
  'Dinner',
];

export function summarizeMealPlan(
  selections: PlateSelection[],
  foods: FoodItem[],
): {
  bySlot: Record<PlateSelection['mealSlot'], Array<{ selection: PlateSelection; food: FoodItem }>>;
  slotCounts: Record<PlateSelection['mealSlot'], number>;
} {
  const byId = new Map<string, FoodItem>(foods.map((f) => [f.id, f]));
  const bySlot: Record<
    PlateSelection['mealSlot'],
    Array<{ selection: PlateSelection; food: FoodItem }>
  > = {
    Breakfast: [],
    Lunch: [],
    Snack: [],
    Dinner: [],
  };
  const slotCounts: Record<PlateSelection['mealSlot'], number> = {
    Breakfast: 0,
    Lunch: 0,
    Snack: 0,
    Dinner: 0,
  };

  for (const selection of selections) {
    const food = byId.get(selection.foodId);
    if (!food || selection.quantity <= 0) continue;
    const slot = MEAL_SLOTS.includes(selection.mealSlot) ? selection.mealSlot : 'Breakfast';
    bySlot[slot].push({ selection, food });
    slotCounts[slot] += selection.quantity;
  }

  return { bySlot, slotCounts };
}

