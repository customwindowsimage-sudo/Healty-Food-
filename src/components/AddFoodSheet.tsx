import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CategoryId, DietType, FoodCategory, NewFoodInput } from '../types/food.ts';
import { validateNewFoodInput } from '../utils/foodLogic.ts';

interface AddFoodSheetProps {
  open: boolean;
  categories: FoodCategory[];
  initialCategoryId: CategoryId;
  onClose: () => void;
  onAddFood: (input: NewFoodInput) => Promise<void>;
}

export function AddFoodSheet({
  open,
  categories,
  initialCategoryId,
  onClose,
  onAddFood,
}: AddFoodSheetProps) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>(initialCategoryId);
  const [dietType, setDietType] = useState<DietType>(
    initialCategoryId === 'meat' || initialCategoryId === 'egg' ? 'non-veg' : 'veg',
  );
  const [serving, setServing] = useState('');
  const [benefit, setBenefit] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCategoryId(initialCategoryId);
      setDietType(
        initialCategoryId === 'meat' || initialCategoryId === 'egg' ? 'non-veg' : 'veg',
      );
      setError(null);
    }
  }, [open, initialCategoryId]);

  if (!open) return null;

  function handleCategoryChange(nextCat: CategoryId) {
    setCategoryId(nextCat);
    setDietType(nextCat === 'meat' || nextCat === 'egg' ? 'non-veg' : 'veg');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const validation = validateNewFoodInput({
      name,
      categoryId,
      dietType,
      serving,
      benefit,
      imageUrl,
    });

    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setSubmitting(true);
    try {
      await onAddFood(validation.normalized);
      setName('');
      setServing('');
      setBenefit('');
      setImageUrl('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save food item.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D1E16]/50 backdrop-blur-xs flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-food-title"
    >
      <div className="w-full max-w-[430px] bg-white rounded-t-3xl border-t border-x border-[#E4EAE6] max-h-[90vh] flex flex-col overflow-hidden">
        <div className="w-10 h-1.5 bg-[#D4DFD9] rounded-full mx-auto mt-3" />

        <div className="px-5 py-4 border-b border-[#EFF4F1] flex items-center justify-between">
          <h2 id="add-food-title" className="font-display text-xl font-semibold text-[#111C17]">
            Add Healthy Food
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add food form"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#4F6359] hover:text-[#111C17] hover:bg-[#EFF4F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div>
            <label
              htmlFor="food-name"
              className="block text-sm font-medium text-[#1F3129] mb-1.5"
            >
              Food Name
            </label>
            <input
              id="food-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Spinach, Almonds, Foxtail Millet"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F8FAF9] border border-[#D4DFD9] text-[#111C17] text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="food-category"
                className="block text-sm font-medium text-[#1F3129] mb-1.5"
              >
                Category
              </label>
              <select
                id="food-category"
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value as CategoryId)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#F8FAF9] border border-[#D4DFD9] text-[#111C17] text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#1F3129] mb-1.5">
                Diet Kind
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF4F1] rounded-xl min-h-[48px]">
                <button
                  type="button"
                  onClick={() => setDietType('veg')}
                  className={`rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                    dietType === 'veg'
                      ? 'bg-white text-[#156144] shadow-xs'
                      : 'text-[#4F6359] hover:text-[#111C17]'
                  }`}
                >
                  Veg
                </button>
                <button
                  type="button"
                  onClick={() => setDietType('non-veg')}
                  className={`rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                    dietType === 'non-veg'
                      ? 'bg-white text-[#9A3412] shadow-xs'
                      : 'text-[#4F6359] hover:text-[#111C17]'
                  }`}
                >
                  Non-Veg
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="food-serving"
              className="block text-sm font-medium text-[#1F3129] mb-1.5"
            >
              Serving Size
            </label>
            <input
              id="food-serving"
              type="text"
              value={serving}
              onChange={(e) => setServing(e.target.value)}
              placeholder="e.g., 1 cup fresh, 30g handful"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F8FAF9] border border-[#D4DFD9] text-[#111C17] text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
            />
          </div>

          <div>
            <label
              htmlFor="food-benefit"
              className="block text-sm font-medium text-[#1F3129] mb-1.5"
            >
              Health Benefit
            </label>
            <input
              id="food-benefit"
              type="text"
              value={benefit}
              onChange={(e) => setBenefit(e.target.value)}
              placeholder="e.g., Iron, fiber, and slow-release energy"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F8FAF9] border border-[#D4DFD9] text-[#111C17] text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
            />
          </div>

          <div>
            <label
              htmlFor="food-image-url"
              className="block text-sm font-medium text-[#1F3129] mb-1.5"
            >
              Image URL (optional)
            </label>
            <input
              id="food-image-url"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F8FAF9] border border-[#D4DFD9] text-[#111C17] text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D4DFD9] text-[#1F3129] font-semibold text-sm hover:bg-[#F8FAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#156144] hover:bg-[#104B34] disabled:opacity-60 text-white font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#156144]"
            >
              {submitting ? 'Saving...' : 'Save Food'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
