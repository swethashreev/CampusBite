import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  History,
  UserCircle2,
  ShoppingBag,
  LogOut,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Store,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest, formatCurrency, resolveAssetUrl } from '../../api/client';
import Modal from '../../components/Modal';
import RazorpayModal from '../../components/RazorpayModal';
import BillModal from '../../components/BillModal';
import InstallAppBanner from '../../components/InstallAppBanner';

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const { items, totalCount, totalAmount, updateQuantity, removeItem, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [cartOpen, setCartOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Online Payment');
  const [notes, setNotes] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  // Razorpay & Bill state
  const [rzpOpen, setRzpOpen] = useState(false);
  const [gatewayOrder, setGatewayOrder] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [billOpen, setBillOpen] = useState(false);

  // Trigger menu refresh callback via window event so FoodMenuPage refreshes stock immediately
  const notifyOrderPlaced = () => {
    window.dispatchEvent(new CustomEvent('campusbite:order-placed'));
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setCheckingOut(true);
    const payloadItems = items.map((i) => ({ food_id: i.food_id, quantity: i.quantity }));

    try {
      if (paymentMethod === 'Pay at Canteen') {
        const order = await apiRequest('/api/orders/offline', {
          method: 'POST',
          body: JSON.stringify({ items: payloadItems, notes: notes.trim() || null }),
        });
        clearCart();
        setNotes('');
        setCartOpen(false);
        setConfirmedOrder(order);
        setBillOpen(true);
        notifyOrderPlaced();
        showToast(`Order ${order.order_code} placed! Pay at canteen counter on pickup.`);
      } else {
        const gwOrder = await apiRequest('/api/payments/razorpay/create-order', {
          method: 'POST',
          body: JSON.stringify({ items: payloadItems }),
        });
        setGatewayOrder(gwOrder);
        setCartOpen(false);
        setRzpOpen(true);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleConfirmRazorpay = async (paymentProof) => {
    setCheckingOut(true);
    const payloadItems = items.map((i) => ({ food_id: i.food_id, quantity: i.quantity }));
    try {
      const order = await apiRequest('/api/payments/razorpay/verify', {
        method: 'POST',
        body: JSON.stringify({
          ...paymentProof,
          items: payloadItems,
          notes: notes.trim() || null,
        }),
      });
      clearCart();
      setNotes('');
      setRzpOpen(false);
      setGatewayOrder(null);
      setConfirmedOrder(order);
      setBillOpen(true);
      notifyOrderPlaced();
      showToast(`Payment successful! Order ${order.order_code} confirmed.`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
      isActive
        ? 'bg-[#E8601C] text-white shadow-sm shadow-[#E8601C]/25'
        : 'text-[#4A2E20] hover:bg-[#F5E9DA] hover:text-[#2A1810]'
    }`;

  const mobileTabClass = ({ isActive }) =>
    `flex-1 flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-bold transition-colors ${
      isActive ? 'text-[#E8601C]' : 'text-[#6B4C3B] hover:text-[#2A1810]'
    }`;

  return (
    <div className="min-h-dvh flex flex-col bg-[#FDF7F0]">
      <InstallAppBanner />

      {/* Top Student Navbar */}
      <header className="sticky top-0 z-30 bg-[#FFFBF6]/95 backdrop-blur-md border-b border-[#EEDFCC] safe-top">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Brand */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#2A1810] flex items-center justify-center shrink-0">
                <UtensilsCrossed className="w-5 h-5 text-[#FF9B5E]" />
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-base sm:text-lg text-[#2A1810] leading-none">
                  CampusBite
                </div>
                <div className="text-[11px] text-[#6B4C3B] truncate mt-0.5">
                  {user?.name} • <span className="font-mono">{user?.register_number}</span>
                </div>
              </div>
            </div>

            {/* Desktop Navigation Tabs (3 main pages) */}
            <nav aria-label="Student navigation" className="hidden md:flex items-center gap-1.5">
              <NavLink to="/student/menu" className={navLinkClass}>
                <UtensilsCrossed className="w-4 h-4" />
                Food Menu
              </NavLink>
              <NavLink to="/student/orders" className={navLinkClass}>
                <History className="w-4 h-4" />
                Order History
              </NavLink>
              <NavLink to="/student/account" className={navLinkClass}>
                <UserCircle2 className="w-4 h-4" />
                My Account
              </NavLink>
            </nav>

            {/* Right Actions: Cart + Logout */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#FF9B5E]" />
                <span className="hidden sm:inline">Cart</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#E8601C] text-white text-xs font-bold">
                  {totalCount}
                </span>
                {totalAmount > 0 && (
                  <span className="hidden sm:inline text-xs text-amber-200 font-semibold">
                    • {formatCurrency(totalAmount)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-[#2A1810] text-sm font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden lg:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-8">
        <Outlet context={{ openCart: () => setCartOpen(true) }} />
      </main>

      {/* Mobile App Bottom Tab Navigation */}
      <nav
        aria-label="Mobile app navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFBF6]/95 backdrop-blur-md border-t border-[#EEDFCC] safe-bottom flex items-center justify-around shadow-[0_-6px_20px_rgba(42,24,16,0.08)]"
      >
        <NavLink to="/student/menu" className={mobileTabClass}>
          <UtensilsCrossed className="w-5 h-5" />
          <span>Menu</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex-1 flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-bold text-[#6B4C3B] hover:text-[#2A1810] relative"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E8601C] text-white text-[10px] font-extrabold flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
        <NavLink to="/student/orders" className={mobileTabClass}>
          <History className="w-5 h-5" />
          <span>Orders</span>
        </NavLink>
        <NavLink to="/student/account" className={mobileTabClass}>
          <UserCircle2 className="w-5 h-5" />
          <span>Account</span>
        </NavLink>
      </nav>

      {/* Shopping Cart & Checkout Modal */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title="Shopping Cart & Checkout"
        subtitle={
          totalCount > 0
            ? `${totalCount} item(s) ready for pre-order`
            : 'Add delicious meals from the canteen menu'
        }
        wide
      >
        {items.length === 0 ? (
          <div className="text-center py-10 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F5E9DA] flex items-center justify-center text-[#E8601C]">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-lg text-[#2A1810]">Your cart is empty</h3>
            <p className="text-sm text-[#6B4C3B] max-w-sm mx-auto">
              Browse the Food Menu to add breakfast, lunch, snacks, or refreshing beverages.
            </p>
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[#E8601C] text-white text-sm font-bold"
            >
              Browse Food Menu
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Cart Items List */}
            <div className="divide-y divide-[#EEDFCC] border border-[#EEDFCC] rounded-2xl bg-white overflow-hidden">
              {items.map((item) => (
                <div
                  key={item.food_id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={resolveAssetUrl(item.image || '/uploads/foods/samosa_plate.jpg')}
                      alt={item.food_name}
                      className="w-16 h-14 rounded-xl object-cover border border-[#EEDFCC] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#2A1810] truncate">
                        {item.food_name}
                      </div>
                      <div className="text-xs text-[#6B4C3B]">
                        {formatCurrency(item.price)} each • {item.available_quantity} in stock
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center rounded-xl border border-[#DFC9B2] bg-[#FDF7F0]">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.food_id, item.quantity - 1, item.available_quantity)
                        }
                        aria-label={`Decrease quantity of ${item.food_name}`}
                        className="p-2 text-[#2A1810] hover:bg-[#F5E9DA] rounded-l-xl"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-bold text-[#2A1810] min-w-[2rem] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.available_quantity}
                        onClick={() =>
                          updateQuantity(item.food_id, item.quantity + 1, item.available_quantity)
                        }
                        aria-label={`Increase quantity of ${item.food_name}`}
                        className="p-2 text-[#2A1810] hover:bg-[#F5E9DA] disabled:opacity-40 rounded-r-xl"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[72px]">
                      <div className="text-sm font-extrabold text-[#2A1810]">
                        {formatCurrency(item.price * item.quantity)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.food_id)}
                      aria-label={`Remove ${item.food_name}`}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Notes */}
            <div>
              <label
                htmlFor="order-notes"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6B4C3B] mb-1.5"
              >
                Kitchen / Pickup Note (Optional)
              </label>
              <input
                id="order-notes"
                type="text"
                maxLength={250}
                placeholder="e.g. Less spicy, picking up at 1:15 PM break..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            {/* Payment Method Selection */}
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-semibold uppercase tracking-wider text-[#6B4C3B] mb-2">
                Select Payment Option
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'Online Payment'
                      ? 'border-[#E8601C] bg-[#FDE9DC]/60 ring-2 ring-[#E8601C]/20'
                      : 'border-[#EEDFCC] bg-white hover:bg-[#FDF7F0]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value="Online Payment"
                    checked={paymentMethod === 'Online Payment'}
                    onChange={() => setPaymentMethod('Online Payment')}
                    className="mt-1 accent-[#E8601C]"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-[#2A1810]">
                      <CreditCard className="w-4 h-4 text-[#E8601C]" />
                      Online Payment
                    </div>
                    <p className="text-xs text-[#6B4C3B] mt-1">
                      Instant UPI, Card, or Netbanking via Razorpay Test Mode with paid digital bill.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'Pay at Canteen'
                      ? 'border-[#E8601C] bg-[#FDE9DC]/60 ring-2 ring-[#E8601C]/20'
                      : 'border-[#EEDFCC] bg-white hover:bg-[#FDF7F0]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value="Pay at Canteen"
                    checked={paymentMethod === 'Pay at Canteen'}
                    onChange={() => setPaymentMethod('Pay at Canteen')}
                    className="mt-1 accent-[#E8601C]"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-[#2A1810]">
                      <Store className="w-4 h-4 text-[#2A1810]" />
                      Pay at Canteen
                    </div>
                    <p className="text-xs text-[#6B4C3B] mt-1">
                      Reserve your meal now and pay cash or UPI directly at the canteen counter.
                    </p>
                  </div>
                </label>
              </div>
            </fieldset>

            {/* Bill Summary & Checkout CTA */}
            <div className="rounded-2xl bg-[#2A1810] text-[#FDF7F0] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-amber-200/80">Total Payable Amount</div>
                <div className="text-2xl font-extrabold text-white">
                  {formatCurrency(totalAmount)}
                </div>
                <div className="text-xs text-amber-200/75 mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Generates unique Order ID & digital receipt
                </div>
              </div>
              <button
                type="button"
                disabled={checkingOut}
                onClick={handleCheckout}
                className="px-6 py-3.5 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-[#E8601C]/30 cursor-pointer"
              >
                {checkingOut
                  ? 'Processing...'
                  : paymentMethod === 'Online Payment'
                  ? `Pay ${formatCurrency(totalAmount)} Online`
                  : `Place Order (${formatCurrency(totalAmount)})`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Razorpay Test Mode Checkout Modal */}
      <RazorpayModal
        open={rzpOpen}
        onClose={() => setRzpOpen(false)}
        gatewayOrder={gatewayOrder}
        student={user}
        onConfirmPayment={handleConfirmRazorpay}
        submitting={checkingOut}
      />

      {/* Digital Bill Confirmation Modal */}
      <BillModal
        order={confirmedOrder}
        open={billOpen}
        onClose={() => {
          setBillOpen(false);
          navigate('/student/orders');
        }}
      />
    </div>
  );
}
