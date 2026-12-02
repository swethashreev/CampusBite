import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Search,
  Plus,
  Minus,
  ShoppingCart,
  RefreshCw,
  BellRing,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { apiRequest, formatCurrency, resolveAssetUrl } from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = ['All', 'Breakfast', 'Lunch', 'Snacks', 'Beverages', 'Desserts', 'Combos'];

export default function FoodMenuPage() {
  const { openCart } = useOutletContext();
  const { items: cartItems, totalCount, totalAmount, addItem, syncWithMenu } = useCart();
  const { showToast } = useToast();

  const [foods, setFoods] = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('All');
  const [cardQuantities, setCardQuantities] = useState({});

  const fetchMenuAndActive = useCallback(async () => {
    try {
      const [menuData, ordersData] = await Promise.all([
        apiRequest('/api/foods'),
        apiRequest('/api/orders'),
      ]);
      setFoods(menuData);
      syncWithMenu(menuData);
      setActiveOrders(
        ordersData.filter((o) => !['Completed', 'Cancelled'].includes(o.order_status))
      );
    } catch (err) {
      showToast(err.message || 'Could not load menu.', 'error');
    } finally {
      setLoading(false);
    }
  }, [syncWithMenu, showToast]);

  useEffect(() => {
    fetchMenuAndActive();
    const timer = setInterval(fetchMenuAndActive, 10000);
    const onPlaced = () => fetchMenuAndActive();
    window.addEventListener('campusbite:order-placed', onPlaced);
    return () => {
      clearInterval(timer);
      window.removeEventListener('campusbite:order-placed', onPlaced);
    };
  }, [fetchMenuAndActive]);

  const filteredFoods = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return foods.filter((f) => {
      const matchCat = category === 'All' || f.category === category;
      const matchSearch =
        !q ||
        f.food_name.toLowerCase().includes(q) ||
        (f.description || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [foods, searchTerm, category]);

  const availableCategories = useMemo(() => {
    const present = new Set(foods.map((f) => f.category));
    return CATEGORIES.filter((c) => c === 'All' || present.has(c));
  }, [foods]);

  const getQty = (foodId) => cardQuantities[foodId] || 1;

  const adjustCardQty = (food, delta) => {
    const current = getQty(food.food_id);
    const next = Math.max(1, Math.min(food.available_quantity || 1, current + delta));
    setCardQuantities((prev) => ({ ...prev, [food.food_id]: next }));
  };

  const handleAddToCart = (food) => {
    const qty = getQty(food.food_id);
    const res = addItem(food, qty);
    showToast(res.message, res.ok ? (res.clamped ? 'info' : 'success') : 'error');
    setCardQuantities((prev) => ({ ...prev, [food.food_id]: 1 }));
  };

  const readyOrder = activeOrders.find((o) => o.order_status === 'Ready for Pickup');

  return (
    <div className="space-y-6 pb-20">
      {/* Live Ready-for-Pickup Banner */}
      {readyOrder && (
        <div className="rounded-2xl bg-emerald-600 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-emerald-600/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base">
                Order {readyOrder.order_code} is Ready for Pickup!
              </div>
              <div className="text-xs text-emerald-100">
                Head to the CampusBite counter to collect your meal.
              </div>
            </div>
          </div>
          <Link
            to="/student/orders"
            className="px-4 py-2 rounded-xl bg-white text-emerald-800 text-xs font-bold self-start sm:self-center"
          >
            View Order & Bill
          </Link>
        </div>
      )}

      {/* Hero & Search Header */}
      <section className="rounded-3xl bg-[#2A1810] text-[#FDF7F0] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#E8601C]/25 blur-3xl pointer-events-none"
        />
        <div className="space-y-2 relative z-10 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF9B5E] uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Fresh Today at Campus Canteen
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Pre-Order Your Meal, Skip the Rush
          </h1>
          <p className="text-sm text-amber-100/80">
            Live kitchen inventory synced directly with the canteen counter. Pick your favorites
            and pay online or at pickup.
          </p>
        </div>

        {/* Search Form */}
        <search className="relative z-10 w-full lg:w-96">
          <form onSubmit={(e) => e.preventDefault()} className="relative">
            <label htmlFor="menu-search" className="sr-only">
              Search food by name
            </label>
            <Search className="w-5 h-5 text-[#8C6D5B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="menu-search"
              type="search"
              placeholder="Search dosa, biryani, chai..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-[#FFFBF6] text-[#2A1810] placeholder:text-[#8C6D5B] border border-[#5C3B28] text-sm"
            />
          </form>
        </search>
      </section>

      {/* Category Filter Pills + Live Sync Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Food categories">
          {availableCategories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#E8601C] text-white shadow-sm shadow-[#E8601C]/25'
                    : 'bg-white border border-[#EEDFCC] text-[#4A2E20] hover:bg-[#F5E9DA]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={fetchMenuAndActive}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-xs font-semibold text-[#4A2E20] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Stock
        </button>
      </div>

      {/* Menu Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-2xl bg-white border border-[#EEDFCC] h-80 animate-pulse"
            />
          ))}
        </div>
      ) : filteredFoods.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EEDFCC] p-12 text-center space-y-3">
          <Utensils className="w-10 h-10 mx-auto text-[#C89F81]" />
          <h2 className="text-lg font-bold text-[#2A1810]">No matching dishes found</h2>
          <p className="text-sm text-[#6B4C3B]">
            Try clearing your search or switching to a different category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredFoods.map((food) => {
            const isAvailable =
              food.availability_status === 'Available' && food.available_quantity > 0;
            const isLowStock = isAvailable && food.available_quantity <= 5;
            const inCartQty =
              cartItems.find((i) => i.food_id === food.food_id)?.quantity || 0;
            const selectedQty = getQty(food.food_id);

            return (
              <article
                key={food.food_id}
                className={`rounded-2xl border bg-[#FFFBF6] overflow-hidden flex flex-col transition-all ${
                  isAvailable
                    ? 'border-[#EEDFCC] hover:shadow-lg hover:shadow-[#2A1810]/8 hover:-translate-y-0.5'
                    : 'border-[#EEDFCC] opacity-70 grayscale-[35%]'
                }`}
              >
                {/* Food Image */}
                <div className="relative aspect-[4/3] bg-[#F5E9DA] overflow-hidden">
                  <img
                    src={resolveAssetUrl(food.image || '/uploads/foods/samosa_plate.jpg')}
                    alt={food.food_name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#2A1810]/85 backdrop-blur-xs text-white text-[11px] font-semibold">
                    {food.category}
                  </span>

                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs ${
                      !isAvailable
                        ? 'bg-red-600 text-white'
                        : isLowStock
                        ? 'bg-amber-400 text-[#2A1810]'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {!isAvailable
                      ? food.availability_status
                      : isLowStock
                      ? `Only ${food.available_quantity} left`
                      : `${food.available_quantity} available`}
                  </span>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-bold text-base text-[#2A1810] leading-snug">
                        {food.food_name}
                      </h2>
                      <span className="font-extrabold text-lg text-[#E8601C] shrink-0">
                        {formatCurrency(food.price)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B4C3B] mt-1.5 line-clamp-2-modern">
                      {food.description || 'Freshly prepared in the campus kitchen.'}
                    </p>
                  </div>

                  {/* Controls */}
                  <div className="space-y-2.5 pt-2 border-t border-[#F2E5D5]">
                    {inCartQty > 0 && (
                      <div className="text-[11px] font-semibold text-emerald-700">
                        {inCartQty} currently in your cart
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-xl border border-[#DFC9B2] bg-white">
                        <button
                          type="button"
                          disabled={!isAvailable || selectedQty <= 1}
                          onClick={() => adjustCardQty(food, -1)}
                          aria-label={`Decrease ${food.food_name} quantity`}
                          className="p-2.5 text-[#2A1810] hover:bg-[#F5E9DA] disabled:opacity-40 rounded-l-xl cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-sm font-bold text-[#2A1810] min-w-[1.75rem] text-center">
                          {selectedQty}
                        </span>
                        <button
                          type="button"
                          disabled={!isAvailable || selectedQty >= food.available_quantity}
                          onClick={() => adjustCardQty(food, 1)}
                          aria-label={`Increase ${food.food_name} quantity`}
                          className="p-2.5 text-[#2A1810] hover:bg-[#F5E9DA] disabled:opacity-40 rounded-r-xl cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => handleAddToCart(food)}
                        className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] disabled:bg-stone-300 disabled:text-stone-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isAvailable ? 'Add to Cart' : 'Out of Stock'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Cart Bar when items are in cart */}
      {totalCount > 0 && (
        <div className="fixed bottom-20 md:bottom-4 inset-x-0 px-4 z-20 pointer-events-none">
          <div className="max-w-3xl mx-auto pointer-events-auto rounded-2xl bg-[#2A1810] text-white px-5 py-3.5 shadow-2xl border border-[#4A2E20] flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-amber-200/80">{totalCount} item(s) in cart</div>
              <div className="text-lg font-extrabold">{formatCurrency(totalAmount)}</div>
            </div>
            <button
              type="button"
              onClick={openCart}
              className="px-5 py-2.5 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              View Cart & Checkout
              <ShoppingCart className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
