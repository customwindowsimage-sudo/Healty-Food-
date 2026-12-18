import { useState } from 'react';
import {
  Apple,
  Carrot,
  Drumstick,
  Egg,
  Minus,
  Nut,
  Plus,
  Trash2,
  Wheat,
} from 'lucide-react';
import type { CategoryId, FoodItem, PlateSelection } from '../types/food.ts';

interface FoodCardProps {
  item: FoodItem;
  categoryName: string;
  selection?: PlateSelection;
  activeMealSlot: PlateSelection['mealSlot'];
  onUpdatePlate: (
    foodId: string,
    quantity: number,
    mealSlot: PlateSelection['mealSlot'],
  ) => Promise<void>;
  onDeleteFood: (foodId: string) => Promise<void>;
}

function CategoryIllustrationIcon({ categoryId }: { categoryId: CategoryId }) {
  switch (categoryId) {
    case 'vegetables':
      return <Carrot className="w-8 h-8 text-[#116A24]" aria-hidden="true" />;
    case 'fruits':
      return <Apple className="w-8 h-8 text-[#116A24]" aria-hidden="true" />;
    case 'nuts':
      return <Nut className="w-8 h-8 text-[#7C5329]" aria-hidden="true" />;
    case 'millets':
      return <Wheat className="w-8 h-8 text-[#8A671A]" aria-hidden="true" />;
    case 'meat':
      return <Drumstick className="w-8 h-8 text-[#9A3412]" aria-hidden="true" />;
    case 'egg':
      return <Egg className="w-8 h-8 text-[#9A3412]" aria-hidden="true" />;
  }
}

export function FoodCard({
  item,
  categoryName,
  selection,
  activeMealSlot,
  onUpdatePlate,
  onDeleteFood,
}: FoodCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const quantity = selection?.quantity ?? 0;
  const mealSlot = selection?.mealSlot ?? activeMealSlot;
  const showImage = Boolean(item.imageUrl) && !imgFailed;

  async function handleQuantityChange(nextQty: number) {
    setBusy(true);
    try {
      await onUpdatePlate(item.id, nextQty, mealSlot);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await onDeleteFood(item.id);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="bg-white border border-[#E6ECE8] rounded-2xl p-2.5 flex flex-col justify-between gap-2.5">
      <div>
        <div className="relative aspect-[4/3] w-full rounded-xl bg-[#F4F6F5] overflow-hidden">
          {showImage ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#F1F6F3] to-[#E3ECE6] px-2 text-center">
              <CategoryIllustrationIcon categoryId={item.categoryId} />
              <span className="text-[11px] font-medium text-[#4F6359] truncate max-w-full">
                {categoryName}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            aria-label={`Delete ${item.name}`}
            className="absolute top-1.5 right-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-white/90 backdrop-blur-xs text-[#6B7E74] hover:text-[#B91C1C] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2 space-y-0.5 px-0.5">
          <p className="text-[11px] font-medium text-[#5B6B63] truncate">
            <span className={item.dietType === 'veg' ? 'text-[#116A24]' : 'text-[#9A3412]'}>
              {item.dietType === 'veg' ? 'Veg' : 'Non-Veg'}
            </span>
            <span aria-hidden="true" className="mx-1">
              ·
            </span>
            <span>{item.serving}</span>
          </p>

          <h3 className="text-sm font-semibold text-[#111C17] leading-snug truncate">
            {item.name}
          </h3>

          <p className="text-[11px] text-[#5B6B63] leading-snug line-clamp-2 min-h-[30px]">
            {item.benefit}
          </p>
        </div>
      </div>

      <div className="pt-1 flex items-center justify-between gap-2">
        {quantity === 0 ? (
          <button
            type="button"
            onClick={() => handleQuantityChange(1)}
            disabled={busy}
            aria-label={`Choose ${item.name}`}
            className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#116A24] bg-[#F2FAF4] hover:bg-[#E4F4E8] disabled:opacity-60 text-[#116A24] text-xs font-bold tracking-wide flex items-center justify-center gap-1 transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
          >
            <span>ADD</span>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : (
          <div className="w-full min-h-[40px] flex items-center justify-between rounded-xl bg-[#116A24] text-white px-1">
            <button
              type="button"
              onClick={() => handleQuantityChange(quantity - 1)}
              disabled={busy}
              aria-label={`Decrease ${item.name} servings`}
              className="min-h-[38px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[#0D561D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span
              aria-label={`${item.name} servings`}
              className="text-xs font-bold tabular-nums"
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => handleQuantityChange(quantity + 1)}
              disabled={busy}
              aria-label={`Increase ${item.name} servings`}
              className="min-h-[38px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[#0D561D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
