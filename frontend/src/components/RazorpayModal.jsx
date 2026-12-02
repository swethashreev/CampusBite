import { useState } from 'react';
import { CreditCard, ShieldCheck, Smartphone, Building2, Loader2 } from 'lucide-react';
import Modal from './Modal';
import { formatCurrency } from '../api/client';

export default function RazorpayModal({
  open,
  onClose,
  gatewayOrder,
  student,
  onConfirmPayment,
  submitting,
}) {
  const [channel, setChannel] = useState('UPI (GPay / PhonePe)');
  const [upiId, setUpiId] = useState('student@okaxis');

  if (!gatewayOrder) return null;

  const handlePay = (e) => {
    e.preventDefault();
    const fakePayId = `pay_rzp_test_${Date.now().toString(36)}${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    onConfirmPayment({
      gateway_order_id: gatewayOrder.gateway_order_id,
      razorpay_payment_id: fakePayId,
      razorpay_signature: 'test_mode_signature',
      payment_channel: channel,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Razorpay Secure Checkout"
      subtitle="Test Mode • CampusBite Official Canteen"
      lightDismiss={!submitting}
    >
      <form onSubmit={handlePay} className="space-y-5">
        <div className="rounded-xl bg-[#2A1810] text-[#FDF7F0] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-amber-200/80">
              CampusBite Canteen
            </div>
            <div className="text-sm font-medium mt-0.5">
              {student?.name} ({student?.register_number})
            </div>
            <div className="text-[11px] font-mono text-amber-200/70 mt-1">
              Ref: {gatewayOrder.gateway_order_id}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-amber-200/80">Payable</div>
            <div className="text-2xl font-extrabold text-[#FF9B5E]">
              {formatCurrency(gatewayOrder.amount)}
            </div>
          </div>
        </div>

        <fieldset className="space-y-2.5">
          <legend className="text-xs font-bold uppercase tracking-wider text-[#6B4C3B] mb-2">
            Select Test Payment Method
          </legend>

          {[
            {
              id: 'UPI (GPay / PhonePe)',
              label: 'UPI / QR Instant Pay',
              desc: 'GPay, PhonePe, Paytm, BHIM UPI',
              icon: Smartphone,
            },
            {
              id: 'Debit / Credit Card',
              label: 'Debit / Credit Card',
              desc: 'Visa, Mastercard, RuPay (Test Card)',
              icon: CreditCard,
            },
            {
              id: 'Netbanking',
              label: 'Campus Netbanking',
              desc: 'SBI, HDFC, ICICI, Axis Test Bank',
              icon: Building2,
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const selected = channel === opt.id;
            return (
              <label
                key={opt.id}
                className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selected
                    ? 'border-[#E8601C] bg-[#FDE9DC]/60 shadow-xs'
                    : 'border-[#EEDFCC] bg-white hover:bg-[#FDF7F0]'
                }`}
              >
                <input
                  type="radio"
                  name="rzp_channel"
                  value={opt.id}
                  checked={selected}
                  onChange={() => setChannel(opt.id)}
                  className="accent-[#E8601C] w-4 h-4"
                />
                <Icon className="w-5 h-5 text-[#E8601C] shrink-0" />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[#2A1810]">{opt.label}</div>
                  <div className="text-xs text-[#6B4C3B]">{opt.desc}</div>
                </div>
              </label>
            );
          })}
        </fieldset>

        {channel.startsWith('UPI') && (
          <div>
            <label htmlFor="upi-id" className="block text-xs font-semibold text-[#4A2E20] mb-1">
              Test UPI ID
            </label>
            <input
              id="upi-id"
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              required
              className="w-full rounded-xl border border-[#DFC9B2] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-[#6B4C3B] bg-[#F5E9DA]/60 rounded-lg px-3 py-2">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Razorpay Test Mode: No real money is charged. Payment generates a verified transaction ID.
          </span>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-sm font-semibold text-[#2A1810]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-[2] py-3 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#E8601C]/20"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying Payment...
              </>
            ) : (
              `Pay ${formatCurrency(gatewayOrder.amount)} Now`
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
