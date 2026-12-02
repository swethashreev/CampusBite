import { useCallback, useEffect, useMemo, useState } from 'react';
import { Receipt, RefreshCw, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest, formatCurrency, formatDateTime } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  OrderProgressStepper,
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/StatusBadges';
import BillModal from '../../components/BillModal';

export default function OrderHistoryPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const data = await apiRequest('/api/orders');
      setOrders(data);
    } catch (err) {
      showToast(err.message || 'Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchOrders();
    const timer = setInterval(fetchOrders, 8000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  const filtered = useMemo(() => {
    if (filter === 'All') return orders;
    if (filter === 'Active') {
      return orders.filter((o) => !['Completed', 'Cancelled'].includes(o.order_status));
    }
    return orders.filter((o) => o.order_status === filter);
  }, [orders, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2A1810]">Order History</h1>
          <p className="text-sm text-[#6B4C3B] mt-1">
            Track live canteen preparation status and download digital bills.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-sm font-semibold text-[#2A1810] self-start cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Status
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Active', 'Completed', 'Cancelled'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              filter === tab
                ? 'bg-[#2A1810] text-white'
                : 'bg-white border border-[#EEDFCC] text-[#4A2E20] hover:bg-[#F5E9DA]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-44 rounded-2xl bg-white border border-[#EEDFCC] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EEDFCC] p-12 text-center space-y-3">
          <ShoppingBag className="w-10 h-10 mx-auto text-[#C89F81]" />
          <h2 className="text-lg font-bold text-[#2A1810]">No orders found</h2>
          <p className="text-sm text-[#6B4C3B]">
            {filter === 'All'
              ? "You haven't placed any canteen pre-orders yet."
              : `No ${filter.toLowerCase()} orders to show.`}
          </p>
          <Link
            to="/student/menu"
            className="inline-flex px-5 py-2.5 rounded-xl bg-[#E8601C] text-white text-sm font-bold"
          >
            Explore Food Menu
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <article
              key={order.order_id}
              className="rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-5 sm:p-6 shadow-xs space-y-5"
            >
              {/* Header Row */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-extrabold text-lg text-[#2A1810]">
                      {order.order_code}
                    </span>
                    <OrderStatusBadge status={order.order_status} />
                    <PaymentStatusBadge status={order.payment_status} />
                  </div>
                  <div className="text-xs text-[#6B4C3B] mt-1">
                    Placed on {formatDateTime(order.order_date)} • {order.payment_method}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs text-[#6B4C3B]">Total Bill</div>
                    <div className="text-xl font-extrabold text-[#E8601C]">
                      {formatCurrency(order.total_amount)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] text-white text-xs font-bold cursor-pointer"
                  >
                    <Receipt className="w-4 h-4 text-[#FF9B5E]" />
                    View Bill
                  </button>
                </div>
              </div>

              {/* Ordered Items Chips */}
              <div className="bg-white rounded-xl border border-[#EEDFCC] p-3.5 flex flex-wrap gap-2.5">
                {order.items.map((item) => (
                  <div
                    key={item.order_item_id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FDF7F0] border border-[#EEDFCC] text-xs"
                  >
                    <span className="font-bold text-[#E8601C]">{item.quantity}×</span>
                    <span className="font-semibold text-[#2A1810]">{item.food_name}</span>
                    <span className="text-[#6B4C3B]">({formatCurrency(item.subtotal)})</span>
                  </div>
                ))}
              </div>

              {/* Progress Stepper */}
              <OrderProgressStepper status={order.order_status} />
            </article>
          ))}
        </div>
      )}

      <BillModal
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
