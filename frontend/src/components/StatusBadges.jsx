import {
  CheckCircle2,
  ChefHat,
  Clock,
  PackageCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

export const ORDER_STEPS = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Completed',
];

const ORDER_BADGE_MAP = {
  Pending: 'bg-amber-100 text-amber-900 border-amber-200',
  Accepted: 'bg-sky-100 text-sky-900 border-sky-200',
  Preparing: 'bg-orange-100 text-orange-900 border-orange-200',
  'Ready for Pickup': 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Completed: 'bg-[#F5E9DA] text-[#2A1810] border-[#DFC9B2]',
  Cancelled: 'bg-red-100 text-red-800 border-red-200',
};

const PAYMENT_BADGE_MAP = {
  Paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Unpaid: 'bg-amber-100 text-amber-900 border-amber-300',
  Pending: 'bg-sky-100 text-sky-800 border-sky-200',
  Failed: 'bg-red-100 text-red-800 border-red-200',
  Refunded: 'bg-stone-200 text-stone-700 border-stone-300',
};

export function OrderStatusBadge({ status }) {
  const Icon =
    status === 'Pending'
      ? Clock
      : status === 'Accepted'
      ? Sparkles
      : status === 'Preparing'
      ? ChefHat
      : status === 'Ready for Pickup'
      ? PackageCheck
      : status === 'Completed'
      ? CheckCircle2
      : XCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
        ORDER_BADGE_MAP[status] || 'bg-stone-100 text-stone-800 border-stone-200'
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        PAYMENT_BADGE_MAP[status] || 'bg-stone-100 text-stone-700 border-stone-200'
      }`}
    >
      {status}
    </span>
  );
}

export function OrderProgressStepper({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 font-medium">
        <XCircle className="w-4 h-4 shrink-0" />
        This order was cancelled. Any deducted stock has been restored.
      </div>
    );
  }

  const currentIdx = ORDER_STEPS.indexOf(status);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-1">
        {ORDER_STEPS.map((step, idx) => {
          const done = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div key={step} className="flex-1 flex flex-col items-center relative">
              <div className="flex items-center w-full">
                <div
                  className={`h-1 flex-1 rounded-l ${
                    idx === 0 ? 'bg-transparent' : done ? 'bg-[#E8601C]' : 'bg-[#EEDFCC]'
                  }`}
                />
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border-2 shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-[#E8601C] border-[#E8601C] text-white ring-4 ring-[#FDE9DC]'
                      : done
                      ? 'bg-[#2A1810] border-[#2A1810] text-white'
                      : 'bg-[#FFFBF6] border-[#DFC9B2] text-[#8C6D5B]'
                  }`}
                >
                  {idx + 1}
                </div>
                <div
                  className={`h-1 flex-1 rounded-r ${
                    idx === ORDER_STEPS.length - 1
                      ? 'bg-transparent'
                      : idx < currentIdx
                      ? 'bg-[#E8601C]'
                      : 'bg-[#EEDFCC]'
                  }`}
                />
              </div>
              <span
                className={`mt-1.5 text-[10px] sm:text-[11px] text-center leading-tight ${
                  isCurrent
                    ? 'font-bold text-[#E8601C]'
                    : done
                    ? 'font-semibold text-[#2A1810]'
                    : 'text-[#8C6D5B]'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
