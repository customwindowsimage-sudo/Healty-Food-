import { CalendarCheck2, Minus, Plus, Trash2 } from 'lucide-react';
import type { FoodCategory, FoodItem, PlateSelection } from '../types/food.ts';
import { MEAL_SLOTS, summarizeMealPlan, summarizePlate } from '../utils/foodLogic.ts';

interface PlateViewProps {
  foods: FoodItem[];
  categories: FoodCategory[];
  plate: PlateSelection[];
  onUpdatePlate: (
    foodId: string,
    quantity: number,
    mealSlot: PlateSelection['mealSlot'],
  ) => Promise<void>;
  onClearPlate: () => Promise<void>;
  onBrowseMealSlot: (slot: PlateSelection['mealSlot']) => void;
}

export function PlateView({
  foods,
  categories,
  plate,
  onUpdatePlate,
  onClearPlate,
  onBrowseMealSlot,
}: PlateViewProps) {
  const summary = summarizePlate(plate, foods);
  const mealPlan = summarizeMealPlan(plate, foods);
  const categoryById = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <section aria-label="Today's Healthy Plan" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#111C17]">
            Today&apos;s Meal Plan
          </h2>
          <p className="mt-0.5 text-xs text-[#4F6359]">
            Organized across Breakfast, Lunch, Snack, and Dinner.
          </p>
        </div>
        {summary.resolvedItems.length > 0 && (
          <button
            type="button"
            onClick={onClearPlate}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#D4DFD9] bg-white text-xs font-semibold text-[#4F6359] hover:text-[#B91C1C] hover:border-[#FECACA] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
          >
            Clear Plan
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white border border-[#E6ECE8] rounded-2xl p-3.5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#4F6359] whitespace-nowrap">Total</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#111C17]">
            {summary.totalServings}
          </p>
        </div>
        <div className="bg-white border border-[#E6ECE8] rounded-2xl p-3.5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#116A24] whitespace-nowrap">Veg</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#111C17]">
            {summary.vegCount}
          </p>
        </div>
        <div className="bg-white border border-[#E6ECE8] rounded-2xl p-3.5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#9A3412] whitespace-nowrap">Non-Veg</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#111C17]">
            {summary.nonVegCount}
          </p>
        </div>
      </div>

      {summary.resolvedItems.length === 0 && (
        <div className="bg-white border border-[#E6ECE8] rounded-2xl p-6 text-center">
          <div className="w-11 h-11 rounded-2xl bg-[#EDF7F0] text-[#116A24] flex items-center justify-center mx-auto mb-3">
            <CalendarCheck2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-[#111C17]">Your daily plan is empty</h3>
          <p className="mt-1 text-xs text-[#4F6359] max-w-xs mx-auto">
            Tap ADD on Banana, Papaya, Watermelon, Muskmelon, Guava, or any item to schedule your meals.
          </p>
          <button
            type="button"
            onClick={() => onBrowseMealSlot('Breakfast')}
            className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#116A24] hover:bg-[#0D561D] text-white text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
          >
            Add Foods to Plan
          </button>
        </div>
      )}

      <div className="space-y-3">
        {MEAL_SLOTS.map((slot) => {
          const items = mealPlan.bySlot[slot];
          const slotCount = mealPlan.slotCounts[slot];

          return (
            <section
              key={slot}
              aria-label={`${slot} meal plan`}
              className="bg-white border border-[#E6ECE8] rounded-2xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#EFF4F1] flex items-center justify-between gap-2 bg-[#FAFDFB]">
                <div>
                  <h3 className="text-sm font-semibold text-[#111C17]">{slot}</h3>
                  <p className="text-[11px] text-[#5B6B63] tabular-nums">
                    {slotCount} {slotCount === 1 ? 'serving' : 'servings'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onBrowseMealSlot(slot)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#EDF7F0] hover:bg-[#DFF1E4] text-xs font-semibold text-[#116A24] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                >
                  + Add to {slot}
                </button>
              </div>

              {items.length === 0 ? (
                <div className="px-4 py-3.5 text-xs text-[#6B7E74]">
                  No items planned for {slot} yet.
                </div>
              ) : (
                <ul className="divide-y divide-[#EFF4F1]">
                  {items.map(({ selection, food }) => (
                    <li key={food.id} className="p-3.5 flex flex-col gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {food.imageUrl ? (
                          <img
                            src={food.imageUrl}
                            alt={food.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#F4F6F5]"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#EFF4F1] flex items-center justify-center text-xs font-semibold text-[#116A24] shrink-0">
                            {food.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#111C17] truncate">
                            {food.name}
                          </p>
                          <p className="text-[11px] text-[#5B6B63] truncate">
                            <span>{categoryById.get(food.categoryId) ?? food.categoryId}</span>
                            <span aria-hidden="true" className="mx-1">
                              ·
                            </span>
                            <span
                              className={
                                food.dietType === 'veg' ? 'text-[#116A24]' : 'text-[#9A3412]'
                              }
                            >
                              {food.dietType === 'veg' ? 'Veg' : 'Non-Veg'}
                            </span>
                            <span aria-hidden="true" className="mx-1">
                              ·
                            </span>
                            <span>{food.serving}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <label className="sr-only" htmlFor={`slot-${food.id}`}>
                          Meal slot for {food.name}
                        </label>
                        <select
                          id={`slot-${food.id}`}
                          value={selection.mealSlot}
                          onChange={(e) =>
                            onUpdatePlate(
                              food.id,
                              selection.quantity,
                              e.target.value as PlateSelection['mealSlot'],
                            )
                          }
                          className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-[#F8FAF9] border border-[#D4DFD9] text-xs font-medium text-[#111C17] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                        >
                          {MEAL_SLOTS.map((mSlot) => (
                            <option key={mSlot} value={mSlot}>
                              {mSlot}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-1 bg-[#116A24] text-white rounded-xl p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdatePlate(
                                  food.id,
                                  selection.quantity - 1,
                                  selection.mealSlot,
                                )
                              }
                              aria-label={`Decrease ${food.name}`}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[#0D561D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="min-w-[24px] text-center text-xs font-bold tabular-nums">
                              {selection.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdatePlate(
                                  food.id,
                                  selection.quantity + 1,
                                  selection.mealSlot,
                                )
                              }
                              aria-label={`Increase ${food.name}`}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[#0D561D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onUpdatePlate(food.id, 0, selection.mealSlot)}
                            aria-label={`Remove ${food.name} from plan`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6B7E74] hover:text-[#B91C1C] hover:bg-[#FEF2F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}
