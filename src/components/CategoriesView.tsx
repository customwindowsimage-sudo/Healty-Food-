import { Apple, Carrot, ChevronRight, Coffee, Drumstick, Egg, Nut, Plus, Wheat } from 'lucide-react';
import type { CategoryId, DietFilter, FoodCategory, FoodItem } from '../types/food.ts';
import { countFoodsByCategory, filterCategoriesByDiet } from '../utils/foodLogic.ts';

interface CategoriesViewProps {
  categories: FoodCategory[];
  foods: FoodItem[];
  dietFilter: DietFilter;
  onSelectCategory: (categoryId: CategoryId) => void;
  onAddFoodForCategory: (categoryId: CategoryId) => void;
}

function CategoryGlyph({ categoryId }: { categoryId: CategoryId }) {
  switch (categoryId) {
    case 'vegetables':
      return <Carrot className="w-5 h-5 text-[#156144]" aria-hidden="true" />;
    case 'fruits':
      return <Apple className="w-5 h-5 text-[#156144]" aria-hidden="true" />;
    case 'nuts':
      return <Nut className="w-5 h-5 text-[#7C5329]" aria-hidden="true" />;
    case 'millets':
      return <Wheat className="w-5 h-5 text-[#8A671A]" aria-hidden="true" />;
    case 'meat':
      return <Drumstick className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />;
    case 'egg':
      return <Egg className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />;
    case 'gut-care':
      return <Coffee className="w-5 h-5 text-[#156144]" aria-hidden="true" />;
  }
}

export function CategoriesView({
  categories,
  foods,
  dietFilter,
  onSelectCategory,
  onAddFoodForCategory,
}: CategoriesViewProps) {
  const visibleCategories = filterCategoriesByDiet(categories, dietFilter);
  const counts = countFoodsByCategory(foods);

  return (
    <section aria-label="Food Categories Directory" className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111C17]">
          All Food Categories
        </h2>
        <p className="mt-1 text-sm text-[#4F6359]">
          Tap any category to browse foods or add items to that section.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5">
        {visibleCategories.map((cat) => {
          const count = counts[cat.id] ?? 0;
          return (
            <div
              key={cat.id}
              className="bg-white border border-[#E4EAE6] rounded-2xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#EFF4F1] flex items-center justify-center shrink-0">
                  <CategoryGlyph categoryId={cat.id} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#4F6359]">
                    <span className={cat.dietType === 'veg' ? 'text-[#156144]' : 'text-[#9A3412]'}>
                      {cat.dietType === 'veg' ? 'Veg' : 'Non-Veg'}
                    </span>
                    <span aria-hidden="true" className="mx-1.5">
                      ·
                    </span>
                    <span className="tabular-nums">
                      {count} {count === 1 ? 'item' : 'items'}
                    </span>
                  </p>
                  <h3 className="mt-0.5 text-lg font-semibold text-[#111C17]">{cat.name}</h3>
                  <p className="mt-1 text-sm text-[#4F6359]">{cat.description}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFF4F1] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#EFF4F1] hover:bg-[#E4ECE7] text-[#111C17] text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
                >
                  <span>Open</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddFoodForCategory(cat.id)}
                  aria-label={`Add item to ${cat.name}`}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#156144] hover:bg-[#104B34] text-white text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
