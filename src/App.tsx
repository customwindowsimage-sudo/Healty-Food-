import { useEffect, useMemo, useState } from 'react';
import {
  Apple,
  CalendarCheck2,
  Carrot,
  ChevronRight,
  Coffee,
  Drumstick,
  Egg,
  LayoutGrid,
  LogOut,
  Nut,
  Plus,
  Search,
  Store,
  Wheat,
} from 'lucide-react';
import {
  clearPlateRequest,
  createFoodRequest,
  deleteFoodRequest,
  fetchAuthStatus,
  fetchFoodsAndPlate,
  loginAdminAccount,
  setupAdminAccount,
  updatePlateRequest,
} from './api/client.ts';
import { AddFoodSheet } from './components/AddFoodSheet.tsx';
import { CategoriesView } from './components/CategoriesView.tsx';
import { FoodCard } from './components/FoodCard.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import { PlateView } from './components/PlateView.tsx';
import type {
  CategoryId,
  DietFilter,
  FoodCategory,
  FoodItem,
  NewFoodInput,
  PlateSelection,
} from './types/food.ts';
import {
  DEFAULT_CATEGORIES,
  MEAL_SLOTS,
  countFoodsByCategory,
  filterCategoriesByDiet,
  filterFoods,
  summarizeMealPlan,
  summarizePlate,
} from './utils/foodLogic.ts';

type ActiveTab = 'chooser' | 'plan' | 'categories';

function CategoryTileIcon({ categoryId }: { categoryId: CategoryId }) {
  switch (categoryId) {
    case 'vegetables':
      return <Carrot className="w-5 h-5 text-[#116A24]" aria-hidden="true" />;
    case 'fruits':
      return <Apple className="w-5 h-5 text-[#116A24]" aria-hidden="true" />;
    case 'nuts':
      return <Nut className="w-5 h-5 text-[#7C5329]" aria-hidden="true" />;
    case 'millets':
      return <Wheat className="w-5 h-5 text-[#8A671A]" aria-hidden="true" />;
    case 'meat':
      return <Drumstick className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />;
    case 'egg':
      return <Egg className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />;
    case 'gut-care':
      return <Coffee className="w-5 h-5 text-[#116A24]" aria-hidden="true" />;
  }
}

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [defaultUsername, setDefaultUsername] = useState<string>('admin');
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);

  const [categories, setCategories] = useState<FoodCategory[]>(DEFAULT_CATEGORIES);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [plate, setPlate] = useState<PlateSelection[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('chooser');
  const [dietFilter, setDietFilter] = useState<DietFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [activeMealSlot, setActiveMealSlot] = useState<PlateSelection['mealSlot']>('Breakfast');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [addSheetOpen, setAddSheetOpen] = useState<boolean>(false);
  const [addSheetCategory, setAddSheetCategory] = useState<CategoryId>('fruits');

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((status) => {
        if (!active) return;
        setNeedsSetup(status.needsSetup);
        setDefaultUsername(status.defaultUsername || 'admin');
      })
      .catch(() => {
        if (!active) return;
        setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadWorkspace(authToken: string) {
    setLoadingData(true);
    setDataError(null);
    try {
      const data = await fetchFoodsAndPlate(authToken);
      setCategories(data.categories);
      setFoods(data.foods);
      setPlate(data.plate);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load food database.';
      setDataError(msg);
      if (msg.toLowerCase().includes('session') || msg.toLowerCase().includes('authentication')) {
        setToken(null);
        setCurrentUser(null);
      }
    } finally {
      setLoadingData(false);
    }
  }

  async function handleSetup(username: string, password: string) {
    const res = await setupAdminAccount(username, password);
    setNeedsSetup(false);
    setToken(res.token);
    setCurrentUser(res.username);
    await loadWorkspace(res.token);
  }

  async function handleLogin(username: string, password: string) {
    const res = await loginAdminAccount(username, password);
    setToken(res.token);
    setCurrentUser(res.username);
    await loadWorkspace(res.token);
  }

  function handleSignOut() {
    setToken(null);
    setCurrentUser(null);
    setFoods([]);
    setPlate([]);
    setActiveTab('chooser');
    fetchAuthStatus()
      .then((status) => {
        setNeedsSetup(status.needsSetup);
        setDefaultUsername(status.defaultUsername || 'admin');
      })
      .catch(() => {});
  }

  async function handleAddFood(input: NewFoodInput) {
    if (!token) return;
    const { item } = await createFoodRequest(token, input);
    setFoods((prev) => [...prev, item]);
    setSelectedCategory(item.categoryId);
    setActiveTab('chooser');
  }

  async function handleDeleteFood(foodId: string) {
    if (!token) return;
    await deleteFoodRequest(token, foodId);
    setFoods((prev) => prev.filter((f) => f.id !== foodId));
    setPlate((prev) => prev.filter((p) => p.foodId !== foodId));
  }

  async function handleUpdatePlate(
    foodId: string,
    quantity: number,
    mealSlot: PlateSelection['mealSlot'],
  ) {
    if (!token) return;
    const res = await updatePlateRequest(token, foodId, quantity, mealSlot);
    setPlate(res.plate);
  }

  async function handleClearPlate() {
    if (!token) return;
    const res = await clearPlateRequest(token);
    setPlate(res.plate);
  }

  function handleDietFilterChange(nextFilter: DietFilter) {
    setDietFilter(nextFilter);
    if (selectedCategory !== 'all') {
      const cat = categories.find((c) => c.id === selectedCategory);
      if (cat && nextFilter !== 'all' && cat.dietType !== nextFilter) {
        setSelectedCategory('all');
      }
    }
  }

  function openAddFoodForCategory(categoryId: CategoryId) {
    setAddSheetCategory(categoryId);
    setAddSheetOpen(true);
  }

  const visibleCategories = useMemo(
    () => filterCategoriesByDiet(categories, dietFilter),
    [categories, dietFilter],
  );

  const countsByCategory = useMemo(() => countFoodsByCategory(foods), [foods]);

  const filteredFoods = useMemo(
    () =>
      filterFoods(foods, {
        categoryId: selectedCategory,
        dietFilter,
        search: searchQuery,
      }),
    [foods, selectedCategory, dietFilter, searchQuery],
  );

  const plateSummary = useMemo(() => summarizePlate(plate, foods), [plate, foods]);
  const mealPlanSummary = useMemo(() => summarizeMealPlan(plate, foods), [plate, foods]);
  const plateByFoodId = useMemo(
    () => new Map(plate.map((sel) => [sel.foodId, sel])),
    [plate],
  );
  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const orderedSections = useMemo(() => {
    const base =
      selectedCategory === 'all'
        ? visibleCategories
        : visibleCategories.filter((c) => c.id === selectedCategory);

    if (selectedCategory !== 'all') return base;

    return [...base].sort((a, b) => {
      const aHas = (countsByCategory[a.id] ?? 0) > 0 ? 0 : 1;
      const bHas = (countsByCategory[b.id] ?? 0) > 0 ? 0 : 1;
      if (aHas !== bHas) return aHas - bHas;
      return a.order - b.order;
    });
  }, [visibleCategories, selectedCategory, countsByCategory]);

  if (!token) {
    return (
      <LoginScreen
        needsSetup={needsSetup}
        defaultUsername={defaultUsername}
        loadingStatus={loadingStatus}
        onLogin={handleLogin}
        onSetup={handleSetup}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#EBF0ED] text-[#111C17] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#F4F6F5] sm:border-x sm:border-[#DDE5E0] pb-20 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E6ECE8]">
          <div className="h-full px-3.5 flex items-center justify-between gap-2">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('chooser');
              }}
              className="font-display text-lg font-semibold tracking-tight text-[#111C17] whitespace-nowrap shrink-0"
            >
              Healthy Food Chooser
            </a>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  openAddFoodForCategory(
                    selectedCategory === 'all' ? 'vegetables' : selectedCategory,
                  )
                }
                aria-label="Add Food"
                className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-[#EDF7F0] hover:bg-[#DFF1E4] text-xs font-semibold text-[#116A24] flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                aria-label={`Sign out ${currentUser ?? 'admin'}`}
                className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#4F6359] hover:text-[#111C17] hover:bg-[#EFF4F1] flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3.5 pt-3.5 space-y-4">
          {dataError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
            >
              {dataError}
            </div>
          )}

          {loadingData ? (
            <div className="py-16 text-center text-sm text-[#4F6359]">
              Loading your saved healthy foods...
            </div>
          ) : (
            <>
              {activeTab === 'chooser' && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <label htmlFor="food-search" className="sr-only">
                        Search foods
                      </label>
                      <Search
                        className="w-4 h-4 text-[#6B7E74] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="food-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search foods..."
                        className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E4EAE6] text-sm text-[#111C17] placeholder:text-[#7B8E85] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                      />
                    </div>

                    <div
                      role="group"
                      aria-label="Diet kind filter"
                      className="inline-flex p-1 bg-white border border-[#E4EAE6] rounded-xl shrink-0"
                    >
                      {(['all', 'veg', 'non-veg'] as const).map((kind) => {
                        const label =
                          kind === 'all' ? 'All' : kind === 'veg' ? 'Veg' : 'Non-Veg';
                        const active = dietFilter === kind;
                        return (
                          <button
                            key={kind}
                            type="button"
                            onClick={() => handleDietFilterChange(kind)}
                            aria-pressed={active}
                            className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24] ${
                              active
                                ? 'bg-[#116A24] text-white'
                                : 'text-[#4F6359] hover:text-[#111C17]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <section
                    aria-label="Today's Plan Summary"
                    className="bg-[#EDF7F0] border border-[#CFE8D6] rounded-2xl p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h1 className="text-sm font-bold text-[#111C17]">
                          Today&apos;s Meal Plan
                        </h1>
                        <p className="text-[11px] text-[#375945] tabular-nums">
                          <span>B {mealPlanSummary.slotCounts.Breakfast}</span>
                          <span aria-hidden="true" className="mx-1">
                            ·
                          </span>
                          <span>L {mealPlanSummary.slotCounts.Lunch}</span>
                          <span aria-hidden="true" className="mx-1">
                            ·
                          </span>
                          <span>S {mealPlanSummary.slotCounts.Snack}</span>
                          <span aria-hidden="true" className="mx-1">
                            ·
                          </span>
                          <span>D {mealPlanSummary.slotCounts.Dinner}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('plan')}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#116A24] hover:bg-[#0D561D] text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                      >
                        <span>View Plan</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1 p-1 bg-white/80 rounded-xl">
                      {MEAL_SLOTS.map((slot) => {
                        const active = activeMealSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setActiveMealSlot(slot)}
                            aria-pressed={active}
                            className={`min-h-[32px] px-1.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24] ${
                              active
                                ? 'bg-[#116A24] text-white'
                                : 'text-[#375945] hover:text-[#111C17]'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section aria-label="Shop by Category" className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-[#111C17]">Categories</h2>
                      {selectedCategory !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setSelectedCategory('all')}
                          className="text-xs font-semibold text-[#116A24] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24] rounded"
                        >
                          Show All
                        </button>
                      )}
                    </div>

                    <div
                      role="tablist"
                      aria-label="Food categories"
                      className="grid grid-cols-3 gap-2"
                    >
                      {visibleCategories
                        .filter((cat) => cat.id !== 'gut-care')
                        .map((cat) => {
                          const active = selectedCategory === cat.id;
                          const count = countsByCategory[cat.id] ?? 0;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() =>
                                setSelectedCategory((prev) => (prev === cat.id ? 'all' : cat.id))
                              }
                              className={`rounded-2xl p-2.5 border text-left transition-colors flex flex-col justify-between gap-1.5 min-h-[82px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24] ${
                                active
                                  ? 'bg-[#EDF7F0] border-[#116A24]'
                                  : 'bg-white border-[#E6ECE8] hover:border-[#C5D3CA]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <div className="w-8 h-8 rounded-xl bg-[#F4F6F5] flex items-center justify-center shrink-0">
                                  <CategoryTileIcon categoryId={cat.id} />
                                </div>
                                <span className="text-[11px] font-semibold tabular-nums text-[#5B6B63]">
                                  {count}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#111C17] truncate">
                                  {cat.name}
                                </p>
                                <p
                                  className={`text-[10px] font-medium ${
                                    cat.dietType === 'veg' ? 'text-[#116A24]' : 'text-[#9A3412]'
                                  }`}
                                >
                                  {cat.dietType === 'veg' ? 'Veg' : 'Non-Veg'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                    </div>

                    {visibleCategories
                      .filter((cat) => cat.id === 'gut-care')
                      .map((cat) => {
                        const active = selectedCategory === cat.id;
                        const count = countsByCategory[cat.id] ?? 0;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              setSelectedCategory((prev) => (prev === cat.id ? 'all' : cat.id))
                            }
                            aria-pressed={active}
                            className={`w-full rounded-2xl p-3 border text-left transition-colors flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24] ${
                              active
                                ? 'bg-[#EDF7F0] border-[#116A24]'
                                : 'bg-white border-[#E6ECE8] hover:border-[#C5D3CA]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-[#EDF7F0] flex items-center justify-center shrink-0">
                                <CategoryTileIcon categoryId={cat.id} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#111C17]">
                                  {cat.name} · Gas, Reflux &amp; Digestion
                                </p>
                                <p className="text-[11px] text-[#5B6B63] truncate">
                                  {cat.description}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-bold tabular-nums text-[#116A24] shrink-0">
                              {count} items
                            </span>
                          </button>
                        );
                      })}
                  </section>

                  <div className="space-y-5 pt-1">
                    {orderedSections.map((category) => {
                      const sectionItems = filteredFoods.filter(
                        (item) => item.categoryId === category.id,
                      );

                      return (
                        <section key={category.id} aria-labelledby={`cat-heading-${category.id}`}>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <div>
                              <h2
                                id={`cat-heading-${category.id}`}
                                className="text-base font-bold text-[#111C17]"
                              >
                                {category.name}
                              </h2>
                              <p className="text-[11px] text-[#5B6B63]">
                                <span
                                  className={
                                    category.dietType === 'veg'
                                      ? 'text-[#116A24] font-medium'
                                      : 'text-[#9A3412] font-medium'
                                  }
                                >
                                  {category.dietType === 'veg' ? 'Veg' : 'Non-Veg'}
                                </span>
                                <span aria-hidden="true" className="mx-1">
                                  ·
                                </span>
                                <span className="tabular-nums">
                                  {sectionItems.length}{' '}
                                  {sectionItems.length === 1 ? 'item' : 'items'}
                                </span>
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => openAddFoodForCategory(category.id)}
                              aria-label={`Add item to ${category.name}`}
                              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#D4DFD9] bg-white hover:bg-[#EFF4F1] text-xs font-semibold text-[#116A24] flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Add</span>
                            </button>
                          </div>

                          {sectionItems.length === 0 ? (
                            <div className="bg-white border border-dashed border-[#CBD8D1] rounded-2xl p-4 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#111C17]">
                                  {searchQuery.trim()
                                    ? `No matching items in ${category.name}.`
                                    : `No items in ${category.name} yet`}
                                </p>
                                <p className="text-[11px] text-[#5B6B63] truncate">
                                  {category.description}
                                </p>
                              </div>
                              {!searchQuery.trim() && (
                                <button
                                  type="button"
                                  onClick={() => openAddFoodForCategory(category.id)}
                                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#EDF7F0] hover:bg-[#DFF1E4] text-xs font-semibold text-[#116A24] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                                >
                                  Add Item
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2.5">
                              {sectionItems.map((item) => (
                                <FoodCard
                                  key={item.id}
                                  item={item}
                                  categoryName={categoryNameById.get(item.categoryId) ?? category.name}
                                  selection={plateByFoodId.get(item.id)}
                                  activeMealSlot={activeMealSlot}
                                  onUpdatePlate={handleUpdatePlate}
                                  onDeleteFood={handleDeleteFood}
                                />
                              ))}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'plan' && (
                <PlateView
                  foods={foods}
                  categories={categories}
                  plate={plate}
                  onUpdatePlate={handleUpdatePlate}
                  onClearPlate={handleClearPlate}
                  onBrowseMealSlot={(slot) => {
                    setActiveMealSlot(slot);
                    setActiveTab('chooser');
                  }}
                />
              )}

              {activeTab === 'categories' && (
                <CategoriesView
                  categories={categories}
                  foods={foods}
                  dietFilter={dietFilter}
                  onSelectCategory={(catId) => {
                    setSelectedCategory(catId);
                    setActiveTab('chooser');
                  }}
                  onAddFoodForCategory={openAddFoodForCategory}
                />
              )}
            </>
          )}
        </main>

        <nav
          aria-label="Mobile Bottom Navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 h-14 bg-white/95 backdrop-blur-md border-t sm:border-x border-[#E6ECE8]"
        >
          <div className="grid grid-cols-3 h-full">
            <button
              type="button"
              onClick={() => setActiveTab('chooser')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                activeTab === 'chooser' ? 'text-[#116A24]' : 'text-[#5B6B63]'
              }`}
            >
              <Store className="w-4 h-4" aria-hidden="true" />
              <span>Chooser</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('plan')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                activeTab === 'plan' ? 'text-[#116A24]' : 'text-[#5B6B63]'
              }`}
            >
              <CalendarCheck2 className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums">
                My Plan{plateSummary.totalServings > 0 ? ` (${plateSummary.totalServings})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                activeTab === 'categories' ? 'text-[#116A24]' : 'text-[#5B6B63]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>Categories</span>
            </button>
          </div>
        </nav>

        <AddFoodSheet
          open={addSheetOpen}
          categories={categories}
          initialCategoryId={addSheetCategory}
          onClose={() => setAddSheetOpen(false)}
          onAddFood={handleAddFood}
        />
      </div>
    </div>
  );
}
