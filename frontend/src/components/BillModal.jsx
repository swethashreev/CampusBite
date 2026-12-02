import { Printer, Receipt, CheckCircle2, Clock } from 'lucide-react';
import Modal from './Modal';
import { formatCurrency, formatDateTime } from '../api/client';
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadges';

export default function BillModal({ order, open, onClose }) {
  if (!order) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Digital Order Bill & Receipt"
      subtitle={`Order ${order.order_code}`}
      wide
    >
      <div className="printable-bill space-y-5">
        {/* Receipt Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-dashed border-[#DFC9B2]">
          <div>
            <div className="flex items-center gap-2 text-[#E8601C] font-bold text-lg">
              <Receipt className="w-5 h-5" />
              <span>CampusBite Canteen</span>
            </div>
            <p className="text-xs text-[#6B4C3B] mt-1">
              College Central Food Court • Counter Pre-Order Receipt
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-[#6B4C3B]">Order ID</div>
            <div className="text-xl font-extrabold text-[#2A1810] font-mono">
              {order.order_code}
            </div>
            <div className="text-xs text-[#6B4C3B] mt-0.5">{formatDateTime(order.order_date)}</div>
          </div>
        </div>

        {/* Student & Order Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FDF7F0] rounded-xl p-4 border border-[#EEDFCC]">
          <div className="space-y-1 text-sm">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#6B4C3B]">
              Student Details
            </div>
            <p className="font-bold text-[#2A1810]">{order.student_name}</p>
            <p className="text-[#4A2E20] font-mono text-xs">
              Reg No: {order.student_register_number}
            </p>
            <p className="text-xs text-[#6B4C3B]">
              {[order.student_department, order.student_year].filter(Boolean).join(' • ')}
            </p>
            {order.student_phone && (
              <p className="text-xs text-[#6B4C3B]">Phone: {order.student_phone}</p>
            )}
          </div>

          <div className="space-y-2 text-sm sm:text-right">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#6B4C3B]">
              Order & Payment Status
            </div>
            <div className="flex sm:justify-end flex-wrap gap-2">
              <OrderStatusBadge status={order.order_status} />
              <PaymentStatusBadge status={order.payment_status} />
            </div>
            <p className="text-xs text-[#4A2E20]">
              Method: <span className="font-semibold">{order.payment_method}</span>
            </p>
            {order.payment?.transaction_id && (
              <p className="text-xs font-mono text-[#6B4C3B]">
                Txn ID: {order.payment.transaction_id}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Bill Table */}
        <div className="overflow-x-auto rounded-xl border border-[#EEDFCC]">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5E9DA] text-[#2A1810] text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3 text-center">Qty</th>
                <th className="px-4 py-3 text-right">Unit Price</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEDFCC] bg-white">
              {order.items.map((item) => (
                <tr key={item.order_item_id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#2A1810]">{item.food_name}</div>
                    {item.category && (
                      <div className="text-xs text-[#6B4C3B]">{item.category}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center font-medium">{item.quantity}</td>
                  <td className="px-4 py-3 text-right text-[#4A2E20]">
                    {formatCurrency(item.unit_price)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#2A1810]">
                    {formatCurrency(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#FDF7F0] border-t-2 border-[#DFC9B2]">
              <tr>
                <td colSpan={3} className="px-4 py-3 text-right font-bold text-[#2A1810]">
                  Total Bill Amount
                </td>
                <td className="px-4 py-3 text-right text-lg font-extrabold text-[#E8601C]">
                  {formatCurrency(order.total_amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {order.notes && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-[#4A2E20]">
            <span className="font-semibold">Special Note:</span> {order.notes}
          </div>
        )}

        {/* Payment Verification Banner */}
        {order.payment_status === 'Paid' ? (
          <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="font-bold">Payment Confirmed ({formatCurrency(order.total_amount)})</div>
              <div className="text-emerald-700 mt-0.5">
                {order.payment?.verified_by || 'Verified'} • Show this Order ID ({order.order_code})
                at the pickup counter.
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950">
            <Clock className="w-5 h-5 text-amber-700 shrink-0" />
            <div>
              <div className="font-bold">Pay at Canteen Counter — {formatCurrency(order.total_amount)} Due</div>
              <div className="text-amber-800 mt-0.5">
                Please pay at the canteen cash/UPI counter when collecting your food.
              </div>
            </div>
          </div>
        )}

        <div className="no-print flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-sm font-semibold text-[#2A1810] transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print / Save Bill
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] text-white text-sm font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
