import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Check,
  X,
  ChefHat,
  PackageCheck,
  CheckCircle2,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Banknote,
} from 'lucide-react';
import { apiRequest, formatCurrency, formatDateTime } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadges';
import BillModal from '../../components/BillModal';
import Modal from '../../components/Modal';

const STATUS_TABS = [
  'All',
  'Pending',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
];

export default function OrderManagementPage() {
  const { refreshStats } = useOutletContext();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const [billOrder, setBillOrder] = useState(null);
  const [offlineConfirmOrder, setOfflineConfirmOrder] = useState(null);
  const [staffChecked, setStaffChecked] = useState(false);
  const [gatewayVerifyInfo, setGatewayVerifyInfo] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const data = await apiRequest('/api/orders');
      setOrders(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchOrders();
    const timer = setInterval(fetchOrders, 6000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusTab === 'All' || o.order_status === statusTab;
      const matchPay =
        paymentFilter === 'All' ||
        (paymentFilter === 'Unpaid Offline' &&
          o.payment_method === 'Pay at Canteen' &&
          o.payment_status === 'Unpaid') ||
        (paymentFilter === 'Online Paid' && o.payment_method === 'Online Payment');
      const matchSearch =
        !q ||
        o.order_code.toLowerCase().includes(q) ||
        o.student_name.toLowerCase().includes(q) ||
        o.student_register_number.toLowerCase().includes(q);
      return matchStatus && matchPay && matchSearch;
    });
  }, [orders, statusTab, paymentFilter, searchTerm]);

  const handleStatusChange = async (order, nextStatus) => {
    setBusyId(order.order_id);
    try {
      const updated = await apiRequest(`/api/orders/${order.order_id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ order_status: nextStatus }),
      });
      setOrders((prev) => prev.map((o) => (o.order_id === updated.order_id ? updated : o)));
      refreshStats?.();
      showToast(`Order ${order.order_code} marked as ${nextStatus}.`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmOfflinePay = async (e) => {
    e.preventDefault();
    if (!offlineConfirmOrder || !staffChecked) return;
    setBusyId(offlineConfirmOrder.order_id);
    try {
      const updated = await apiRequest(
        `/api/payments/offline/${offlineConfirmOrder.order_id}/mark-paid`,
        {
          method: 'POST',
          body: JSON.stringify({ staff_confirmed: true }),
        }
      );
      setOrders((prev) => prev.map((o) => (o.order_id === updated.order_id ? updated : o)));
      setOfflineConfirmOrder(null);
      setStaffChecked(false);
      refreshStats?.();
      showToast(`Offline payment verified for ${updated.order_code}!`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyGateway = async (order) => {
    setBusyId(order.order_id);
    try {
      const proof = await apiRequest(`/api/payments/verify-gateway/${order.order_id}`, {
        method: 'POST',
      });
      setGatewayVerifyInfo(proof);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2A1810]">Order & Payment Management</h1>
          <p className="text-sm text-[#6B4C3B] mt-0.5">
            Accept incoming student pre-orders, update kitchen progress, and verify payments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchOrders();
            refreshStats?.();
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-sm font-semibold text-[#2A1810] self-start cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Sync Orders
        </button>
      </div>

      {/* Filters & Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                statusTab === tab
                  ? 'bg-[#E8601C] text-white'
                  : 'bg-white border border-[#EEDFCC] text-[#4A2E20] hover:bg-[#F5E9DA]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {['All', 'Unpaid Offline', 'Online Paid'].map((pf) => (
              <button
                key={pf}
                type="button"
                onClick={() => setPaymentFilter(pf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  paymentFilter === pf
                    ? 'bg-[#2A1810] text-white border-[#2A1810]'
                    : 'bg-[#FFFBF6] text-[#4A2E20] border-[#DFC9B2] hover:bg-[#F5E9DA]'
                }`}
              >
                {pf}
              </button>
            ))}
          </div>

          <search className="w-full sm:w-80">
            <form onSubmit={(e) => e.preventDefault()} className="relative">
              <Search className="w-4 h-4 text-[#8C6D5B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder="Search Order ID, student, reg no..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-[#DFC9B2] bg-white text-sm"
              />
            </form>
          </search>
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 rounded-2xl bg-white border border-[#EEDFCC] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#EEDFCC] p-12 text-center text-sm text-[#6B4C3B]">
          No orders match your selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const isBusy = busyId === order.order_id;
            const isUnpaidOffline =
              order.payment_method === 'Pay at Canteen' &&
              order.payment_status === 'Unpaid' &&
              order.order_status !== 'Cancelled';

            return (
              <article
                key={order.order_id}
                className={`rounded-2xl border p-5 space-y-4 transition-all ${
                  isUnpaidOffline
                    ? 'bg-amber-50/50 border-amber-300'
                    : 'bg-[#FFFBF6] border-[#EEDFCC]'
                }`}
              >
                {/* Top Row */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono font-extrabold text-lg text-[#2A1810]">
                        {order.order_code}
                      </span>
                      <OrderStatusBadge status={order.order_status} />
                      <PaymentStatusBadge status={order.payment_status} />
                    </div>
                    <div className="text-sm font-semibold text-[#2A1810]">
                      {order.student_name}{' '}
                      <span className="font-mono text-xs text-[#6B4C3B]">
                        ({order.student_register_number})
                      </span>
                    </div>
                    <div className="text-xs text-[#6B4C3B]">
                      {formatDateTime(order.order_date)} • Method:{' '}
                      <span className="font-semibold text-[#2A1810]">{order.payment_method}</span>
                      {order.payment?.transaction_id && (
                        <span className="ml-2 font-mono text-[11px] bg-[#F5E9DA] px-2 py-0.5 rounded">
                          Txn: {order.payment.transaction_id}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-[#6B4C3B]">Bill Amount</div>
                    <div className="text-2xl font-extrabold text-[#E8601C]">
                      {formatCurrency(order.total_amount)}
                    </div>
                  </div>
                </div>

                {/* Ordered Items */}
                <div className="flex flex-wrap gap-2 bg-white rounded-xl border border-[#EEDFCC] p-3">
                  {order.items.map((item) => (
                    <span
                      key={item.order_item_id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FDF7F0] border border-[#EEDFCC] text-xs"
                    >
                      <strong className="text-[#E8601C]">{item.quantity}×</strong>
                      <span className="font-semibold text-[#2A1810]">{item.food_name}</span>
                    </span>
                  ))}
                  {order.notes && (
                    <span className="w-full text-xs text-amber-900 pt-1">
                      Note: {order.notes}
                    </span>
                  )}
                </div>

                {/* Action Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {/* Order Workflow Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {order.order_status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(order, 'Accepted')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Order
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(order, 'Cancelled')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    )}

                    {order.order_status === 'Accepted' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order, 'Preparing')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-xs font-bold cursor-pointer"
                      >
                        <ChefHat className="w-3.5 h-3.5" />
                        Mark Preparing
                      </button>
                    )}

                    {order.order_status === 'Preparing' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order, 'Ready for Pickup')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        Mark Ready for Pickup
                      </button>
                    )}

                    {order.order_status === 'Ready for Pickup' && (
                      <button
                        type="button"
                        disabled={isBusy || order.payment_status !== 'Paid'}
                        title={
                          order.payment_status !== 'Paid'
                            ? 'Verify offline payment before completing order'
                            : 'Complete handover'
                        }
                        onClick={() => handleStatusChange(order, 'Completed')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] disabled:opacity-45 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Mark Completed
                      </button>
                    )}

                    {['Accepted', 'Preparing'].includes(order.order_status) && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order, 'Cancelled')}
                        className="px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>

                  {/* Payment & Bill Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {isUnpaidOffline && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setStaffChecked(false);
                          setOfflineConfirmOrder(order);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#2A1810] text-xs font-extrabold cursor-pointer"
                      >
                        <Banknote className="w-4 h-4" />
                        Verify & Mark Paid
                      </button>
                    )}

                    {order.payment_method === 'Online Payment' &&
                      order.payment_status === 'Paid' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleVerifyGateway(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          Verify Gateway
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() => setBillOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-[#2A1810] text-xs font-bold cursor-pointer"
                    >
                      <Receipt className="w-4 h-4 text-[#E8601C]" />
                      View Bill
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Offline Cash Payment Staff Confirmation Modal */}
      <Modal
        open={Boolean(offlineConfirmOrder)}
        onClose={() => setOfflineConfirmOrder(null)}
        title="Verify Offline Canteen Payment"
        subtitle={`Order ${offlineConfirmOrder?.order_code} • ${formatCurrency(
          offlineConfirmOrder?.total_amount
        )}`}
      >
        <form onSubmit={handleConfirmOfflinePay} className="space-y-4">
          <div className="rounded-xl bg-[#FDF7F0] border border-[#EEDFCC] p-4 text-sm space-y-1">
            <div>
              Student: <strong>{offlineConfirmOrder?.student_name}</strong> (
              {offlineConfirmOrder?.student_register_number})
            </div>
            <div>
              Amount Due:{' '}
              <strong className="text-[#E8601C]">
                {formatCurrency(offlineConfirmOrder?.total_amount)}
              </strong>
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-amber-300 bg-amber-50 text-xs text-[#2A1810] cursor-pointer">
            <input
              type="checkbox"
              checked={staffChecked}
              onChange={(e) => setStaffChecked(e.target.checked)}
              className="mt-0.5 accent-[#E8601C] w-4 h-4"
            />
            <span>
              <strong>Staff Confirmation:</strong> I confirm that the full offline payment (cash or
              counter UPI) has been received by canteen counter staff.
            </span>
          </label>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setOfflineConfirmOrder(null)}
              className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!staffChecked || busyId === offlineConfirmOrder?.order_id}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold"
            >
              Confirm & Mark Paid
            </button>
          </div>
        </form>
      </Modal>

      {/* Gateway Verification Proof Modal */}
      <Modal
        open={Boolean(gatewayVerifyInfo)}
        onClose={() => setGatewayVerifyInfo(null)}
        title="Payment Gateway Verification"
        subtitle={gatewayVerifyInfo?.order_code}
      >
        {gatewayVerifyInfo && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0" />
              <div>
                <div className="font-bold text-emerald-900">
                  {gatewayVerifyInfo.verified ? 'Payment Verified' : 'Verification Pending'}
                </div>
                <div className="text-xs text-emerald-800">
                  Status: {gatewayVerifyInfo.gateway_status}
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs bg-white rounded-xl border border-[#EEDFCC] p-4">
              <div>
                <dt className="text-[#6B4C3B]">Transaction ID</dt>
                <dd className="font-mono font-bold text-[#2A1810] mt-0.5">
                  {gatewayVerifyInfo.transaction_id}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B4C3B]">Paid Amount</dt>
                <dd className="font-bold text-[#E8601C] mt-0.5">
                  {formatCurrency(gatewayVerifyInfo.amount)}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B4C3B]">Gateway Order ID</dt>
                <dd className="font-mono text-[#2A1810] mt-0.5">
                  {gatewayVerifyInfo.gateway_order_id || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B4C3B]">Channel</dt>
                <dd className="text-[#2A1810] mt-0.5">{gatewayVerifyInfo.verified_by}</dd>
              </div>
            </dl>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setGatewayVerifyInfo(null)}
                className="px-5 py-2.5 rounded-xl bg-[#2A1810] text-white text-sm font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      <BillModal
        order={billOrder}
        open={Boolean(billOrder)}
        onClose={() => setBillOrder(null)}
      />
    </div>
  );
}
