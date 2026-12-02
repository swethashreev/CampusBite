import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Minus,
  Pencil,
  Trash2,
  Search,
  Upload,
  Eye,
  EyeOff,
  PackageCheck,
} from 'lucide-react';
import { apiRequest, formatCurrency, resolveAssetUrl } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

const CATEGORIES = ['Breakfast', 'Lunch', 'Snacks', 'Beverages', 'Desserts', 'Combos'];

const EMPTY_FORM = {
  food_name: '',
  description: '',
  category: 'Breakfast',
  price: '',
  available_quantity: '20',
  availability_status: 'Available',
  image_url: '',
};

export default function FoodInventoryPage() {
  const { refreshStats } = useOutletContext();
  const { showToast } = useToast();

  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Add / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadFoods = useCallback(async () => {
    try {
      const data = await apiRequest('/api/foods');
      setFoods(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadFoods();
  }, [loadFoods]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return foods.filter((f) => {
      const matchCat = categoryFilter === 'All' || f.category === categoryFilter;
      const matchSearch =
        !q ||
        f.food_name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [foods, searchTerm, categoryFilter]);

  const openAddModal = () => {
    setEditingFood(null);
    setFormState(EMPTY_FORM);
    setImageFile(null);
    setImagePreview('');
    setFormOpen(true);
  };

  const openEditModal = (food) => {
    setEditingFood(food);
    setFormState({
      food_name: food.food_name,
      description: food.description || '',
      category: food.category,
      price: String(food.price),
      available_quantity: String(food.available_quantity),
      availability_status: food.availability_status,
      image_url: food.image || '',
    });
    setImageFile(null);
    setImagePreview(food.image || '');
    setFormOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSaveFood = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('food_name', formState.food_name.trim());
      fd.append('description', formState.description.trim());
      fd.append('category', formState.category);
      fd.append('price', formState.price);
      fd.append('available_quantity', formState.available_quantity);
      fd.append('availability_status', formState.availability_status);
      if (formState.image_url.trim()) {
        fd.append('image_url', formState.image_url.trim());
      }
      if (imageFile) {
        fd.append('image_file', imageFile);
      }

      if (editingFood) {
        await apiRequest(`/api/foods/${editingFood.food_id}`, {
          method: 'PUT',
          body: fd,
        });
        showToast(`Updated "${formState.food_name}".`);
      } else {
        await apiRequest('/api/foods', {
          method: 'POST',
          body: fd,
        });
        showToast(`Added "${formState.food_name}" to the menu!`);
      }
      setFormOpen(false);
      await loadFoods();
      refreshStats?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const adjustStock = async (food, payload) => {
    try {
      const updated = await apiRequest(`/api/foods/${food.food_id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setFoods((prev) => prev.map((f) => (f.food_id === updated.food_id ? updated : f)));
      refreshStats?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/foods/${deleteTarget.food_id}`, { method: 'DELETE' });
      showToast(`Deleted "${deleteTarget.food_name}".`);
      setDeleteTarget(null);
      await loadFoods();
      refreshStats?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Title & Add CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2A1810]">Food & Inventory Management</h1>
          <p className="text-sm text-[#6B4C3B] mt-0.5">
            Add dishes, manage images, and control live stock counts visible to students.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-sm font-bold shadow-md shadow-[#E8601C]/20 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Food Item
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#2A1810] text-white'
                  : 'bg-white border border-[#EEDFCC] text-[#4A2E20] hover:bg-[#F5E9DA]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <search className="w-full md:w-72">
          <form onSubmit={(e) => e.preventDefault()} className="relative">
            <Search className="w-4 h-4 text-[#8C6D5B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search inventory..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-[#DFC9B2] bg-white text-sm"
            />
          </form>
        </search>
      </div>

      {/* Inventory Table */}
      <div className="rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5E9DA] text-[#2A1810] text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Food Item</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Stock Control</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEDFCC] bg-white">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#6B4C3B]">
                    Loading menu inventory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#6B4C3B]">
                    No food items match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((food) => {
                  const isOut = food.available_quantity === 0;
                  const isDisabled = food.availability_status === 'Unavailable';
                  return (
                    <tr key={food.food_id} className="hover:bg-[#FDF7F0]/60 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <img
                            src={resolveAssetUrl(food.image || '/uploads/foods/samosa_plate.jpg')}
                            alt={food.food_name}
                            className="w-14 h-12 rounded-xl object-cover border border-[#EEDFCC] shrink-0"
                          />
                          <div>
                            <div className="font-bold text-[#2A1810]">{food.food_name}</div>
                            <div className="text-xs text-[#6B4C3B] line-clamp-1 max-w-xs">
                              {food.description}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-lg bg-[#FDF7F0] border border-[#EEDFCC] text-xs font-semibold text-[#4A2E20]">
                          {food.category}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 font-extrabold text-[#E8601C]">
                        {formatCurrency(food.price)}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={food.available_quantity <= 0}
                            onClick={() => adjustStock(food, { delta: -1 })}
                            aria-label={`Decrease stock for ${food.food_name}`}
                            className="p-1.5 rounded-lg border border-[#DFC9B2] hover:bg-[#F5E9DA] disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            className={`min-w-[2.5rem] text-center font-bold text-sm ${
                              isOut
                                ? 'text-red-600'
                                : food.available_quantity <= 5
                                ? 'text-amber-700'
                                : 'text-[#2A1810]'
                            }`}
                          >
                            {food.available_quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustStock(food, { delta: 1 })}
                            aria-label={`Increase stock for ${food.food_name}`}
                            className="p-1.5 rounded-lg border border-[#DFC9B2] hover:bg-[#F5E9DA] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustStock(food, { delta: 10 })}
                            className="ml-1 px-2 py-1 rounded-lg bg-[#F5E9DA] hover:bg-[#EEDFCC] text-[11px] font-bold text-[#2A1810] cursor-pointer"
                          >
                            +10
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                              food.availability_status === 'Available'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                : food.availability_status === 'Out of Stock'
                                ? 'bg-red-100 text-red-800 border-red-200'
                                : 'bg-stone-200 text-stone-700 border-stone-300'
                            }`}
                          >
                            {food.availability_status}
                          </span>

                          {!isOut && (
                            <button
                              type="button"
                              title={
                                isDisabled ? 'Mark as Available' : 'Set as Temporarily Unavailable'
                              }
                              onClick={() =>
                                adjustStock(food, {
                                  availability_status: isDisabled ? 'Available' : 'Unavailable',
                                })
                              }
                              className="p-1.5 rounded-lg text-[#6B4C3B] hover:bg-[#F5E9DA] cursor-pointer"
                            >
                              {isDisabled ? (
                                <Eye className="w-4 h-4 text-emerald-700" />
                              ) : (
                                <EyeOff className="w-4 h-4 text-stone-500" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(food)}
                            aria-label={`Edit ${food.food_name}`}
                            className="p-2 rounded-lg border border-[#DFC9B2] hover:bg-[#F5E9DA] text-[#2A1810] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(food)}
                            aria-label={`Delete ${food.food_name}`}
                            className="p-2 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Food Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingFood ? `Edit ${editingFood.food_name}` : 'Add New Food Item'}
        subtitle="Changes immediately update the live student menu."
        wide
      >
        <form onSubmit={handleSaveFood} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="f-name" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Food Name *
              </label>
              <input
                id="f-name"
                type="text"
                required
                minLength={2}
                value={formState.food_name}
                onChange={(e) => setFormState((s) => ({ ...s, food_name: e.target.value }))}
                placeholder="e.g. Paneer Tikka Roll"
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="f-cat" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Category *
              </label>
              <select
                id="f-cat"
                value={formState.category}
                onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-price" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Price (₹) *
              </label>
              <input
                id="f-price"
                type="number"
                step="0.5"
                min="1"
                required
                value={formState.price}
                onChange={(e) => setFormState((s) => ({ ...s, price: e.target.value }))}
                placeholder="e.g. 65"
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="f-qty" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Available Stock Quantity *
              </label>
              <input
                id="f-qty"
                type="number"
                min="0"
                required
                value={formState.available_quantity}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, available_quantity: e.target.value }))
                }
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="f-status" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Availability Status
              </label>
              <select
                id="f-status"
                value={formState.availability_status}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, availability_status: e.target.value }))
                }
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              >
                <option value="Available">Available</option>
                <option value="Unavailable">Unavailable (Hidden / Disabled)</option>
              </select>
              <p className="text-[11px] text-[#6B4C3B] mt-1">
                Automatically switches to Out of Stock when quantity reaches 0.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="f-desc" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Description
              </label>
              <textarea
                id="f-desc"
                rows={2}
                value={formState.description}
                onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                placeholder="Short appetizing description for students..."
                className="w-full rounded-xl border border-[#DFC9B2] bg-white p-3 text-sm"
              />
            </div>

            {/* Image Upload + Preview */}
            <div className="sm:col-span-2 rounded-2xl border border-[#EEDFCC] bg-[#FDF7F0] p-4 space-y-3">
              <div className="text-xs font-bold text-[#2A1810]">Food Image</div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {imagePreview ? (
                  <img
                    src={resolveAssetUrl(imagePreview)}
                    alt="Preview"
                    className="w-24 h-20 rounded-xl object-cover border border-[#DFC9B2] shrink-0"
                  />
                ) : (
                  <div className="w-24 h-20 rounded-xl border border-dashed border-[#DFC9B2] bg-white flex items-center justify-center text-xs text-[#8C6D5B] shrink-0">
                    No Image
                  </div>
                )}

                <div className="flex-1 w-full space-y-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#DFC9B2] hover:bg-[#F5E9DA] text-xs font-bold text-[#2A1810] cursor-pointer">
                    <Upload className="w-4 h-4 text-[#E8601C]" />
                    Upload Image File
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Or paste an image URL / path (e.g. /uploads/foods/masala_dosa.jpg)"
                    value={formState.image_url}
                    onChange={(e) => {
                      setFormState((s) => ({ ...s, image_url: e.target.value }));
                      if (!imageFile) setImagePreview(e.target.value);
                    }}
                    className="w-full min-h-[40px] rounded-xl border border-[#DFC9B2] bg-white px-3 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <PackageCheck className="w-4 h-4" />
              {saving ? 'Saving...' : editingFood ? 'Save Changes' : 'Add to Menu'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Food Item?"
        subtitle="This permanently removes the dish from the active canteen menu."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4A2E20]">
            Are you sure you want to delete{' '}
            <strong className="text-[#2A1810]">{deleteTarget?.food_name}</strong>? Past student
            order bills will still preserve the dish name.
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white text-sm font-semibold"
            >
              Keep Item
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold"
            >
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
