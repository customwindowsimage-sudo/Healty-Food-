import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CATEGORIES,
  INITIAL_SEED_FOODS,
  SEED_FRUIT_ITEMS,
  countFoodsByCategory,
  filterCategoriesByDiet,
  filterFoods,
  sanitizeImageUrl,
  summarizeMealPlan,
  summarizePlate,
  validateNewFoodInput,
} from './foodLogic.ts';

test('default seed contains 6 requested fruits, 4 gut care items, and empty other categories', () => {
  const counts = countFoodsByCategory(INITIAL_SEED_FOODS);
  assert.equal(counts.fruits, 6);
  assert.equal(counts['gut-care'], 4);
  assert.equal(counts.vegetables, 0);
  assert.equal(counts.nuts, 0);
  assert.equal(counts.millets, 0);
  assert.equal(counts.meat, 0);
  assert.equal(counts.egg, 0);
  assert.deepEqual(
    SEED_FRUIT_ITEMS.map((item) => item.name),
    ['Banana', 'Papaya', 'Watermelon', 'Muskmelon', 'Guava', 'Jamun Fruit'],
  );
  const tea = INITIAL_SEED_FOODS.find((item) => item.id === 'gut-gas-tea');
  assert.ok(tea);
  assert.equal(tea.ingredients?.length, 6);
  assert.ok(tea.preparation?.includes('5 min'));
});

test('filterCategoriesByDiet separates veg and non-veg categories accurately', () => {
  const vegCats = filterCategoriesByDiet(DEFAULT_CATEGORIES, 'veg').map((c) => c.id);
  const nonVegCats = filterCategoriesByDiet(DEFAULT_CATEGORIES, 'non-veg').map((c) => c.id);
  const allCats = filterCategoriesByDiet(DEFAULT_CATEGORIES, 'all').map((c) => c.id);

  assert.deepEqual(vegCats, ['vegetables', 'fruits', 'nuts', 'millets', 'gut-care']);
  assert.deepEqual(nonVegCats, ['meat', 'egg']);
  assert.equal(allCats.length, 7);
});

test('filterFoods filters by category, dietType, and search term', () => {
  const res = filterFoods(SEED_FRUIT_ITEMS, {
    categoryId: 'fruits',
    dietFilter: 'veg',
    search: 'melon',
  });
  assert.deepEqual(
    res.map((r) => r.name),
    ['Watermelon', 'Muskmelon'],
  );

  const nonVegFruits = filterFoods(SEED_FRUIT_ITEMS, {
    categoryId: 'fruits',
    dietFilter: 'non-veg',
  });
  assert.equal(nonVegFruits.length, 0);
});

test('sanitizeImageUrl blocks javascript: and data: schemes while keeping valid local/https URLs', () => {
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeImageUrl('data:text/html,<script>'), undefined);
  assert.equal(
    sanitizeImageUrl('/src/assets/images/fruit_banana_1797570256526.jpg'),
    '/src/assets/images/fruit_banana_1797570256526.jpg',
  );
  assert.equal(sanitizeImageUrl('https://example.com/apple.jpg'), 'https://example.com/apple.jpg');
});

test('validateNewFoodInput rejects short names and bad categories, normalizes defaults', () => {
  const bad = validateNewFoodInput({ name: 'A', categoryId: 'vegetables', dietType: 'veg' });
  assert.equal(bad.valid, false);

  const good = validateNewFoodInput({
    name: '  Spinach  ',
    categoryId: 'vegetables',
    dietType: 'veg',
  });
  assert.equal(good.valid, true);
  if (good.valid) {
    assert.equal(good.normalized.name, 'Spinach');
    assert.equal(good.normalized.serving, '1 serving');
  }
});

test('summarizePlate counts veg vs non-veg servings cleanly', () => {
  const allFoods = [
    ...SEED_FRUIT_ITEMS,
    {
      id: 'egg-boiled',
      name: 'Boiled Egg',
      categoryId: 'egg' as const,
      dietType: 'non-veg' as const,
      serving: '2 eggs',
      benefit: 'Complete protein',
      createdAt: '2026-01-01T00:00:05.000Z',
    },
  ];
  const summary = summarizePlate(
    [
      { foodId: 'fruit-banana', quantity: 2, mealSlot: 'Breakfast', updatedAt: '2026-01-01' },
      { foodId: 'egg-boiled', quantity: 1, mealSlot: 'Breakfast', updatedAt: '2026-01-01' },
    ],
    allFoods,
  );
  assert.equal(summary.totalServings, 3);
  assert.equal(summary.vegCount, 2);
  assert.equal(summary.nonVegCount, 1);
  assert.equal(summary.resolvedItems.length, 2);
});

test('summarizeMealPlan groups chosen foods into Breakfast, Lunch, Snack, Dinner', () => {
  const plan = summarizeMealPlan(
    [
      { foodId: 'fruit-banana', quantity: 2, mealSlot: 'Breakfast', updatedAt: '2026-01-01' },
      { foodId: 'fruit-guava', quantity: 1, mealSlot: 'Snack', updatedAt: '2026-01-01' },
    ],
    SEED_FRUIT_ITEMS,
  );
  assert.equal(plan.slotCounts.Breakfast, 2);
  assert.equal(plan.slotCounts.Lunch, 0);
  assert.equal(plan.slotCounts.Snack, 1);
  assert.equal(plan.slotCounts.Dinner, 0);
  assert.equal(plan.bySlot.Breakfast[0]?.food.name, 'Banana');
  assert.equal(plan.bySlot.Snack[0]?.food.name, 'Guava');
});

