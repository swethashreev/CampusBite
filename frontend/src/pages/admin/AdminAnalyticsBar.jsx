import {
  IndianRupee,
  Clock,
  Store,
  AlertTriangle,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import { formatCurrency } from '../../api/client';

export default function AdminAnalyticsBar({ stats }) {
  if (!stats) return null;

  const maxDailyRev = Math.max(1, ...stats.daily_trend.map((d) => d.revenue));
  const maxItemUnits = Math.max(1, ...(stats.top_items || []).map((i) => i.units_sold));

  return (
    <section className="space-y-4">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#6B4C3B]">Collected Revenue</div>
            <div className="text-2xl font-extrabold text-[#2A1810] mt-1">
              {formatCurrency(stats.total_revenue)}
            </div>
            <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
              {stats.completed_orders} completed orders
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#6B4C3B]">Active Kitchen Queue</div>
            <div className="text-2xl font-extrabold text-[#E8601C] mt-1">
              {stats.pending_orders + stats.in_progress_orders + stats.ready_orders}
            </div>
            <div className="text-[11px] text-[#6B4C3B] mt-0.5">
              {stats.pending_orders} pending • {stats.ready_orders} ready
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#FDE9DC] text-[#E8601C] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#6B4C3B]">Unpaid Counter Bills</div>
            <div className="text-2xl font-extrabold text-amber-700 mt-1">
              {formatCurrency(stats.unpaid_offline_amount)}
            </div>
            <div className="text-[11px] text-[#6B4C3B] mt-0.5">
              {stats.unpaid_offline_count} Pay-at-Canteen order(s)
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#6B4C3B]">Inventory Alerts</div>
            <div className="text-2xl font-extrabold text-[#2A1810] mt-1">
              {stats.out_of_stock_items + stats.low_stock_items}
            </div>
            <div className="text-[11px] text-red-700 font-medium mt-0.5">
              {stats.out_of_stock_items} out of stock • {stats.low_stock_items} low
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 7-Day Revenue Bar Chart */}
        <div className="lg:col-span-7 rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 font-bold text-sm text-[#2A1810]">
              <TrendingUp className="w-4 h-4 text-[#E8601C]" />
              7-Day Canteen Order Volume & Revenue
            </div>
            <span className="text-xs text-[#6B4C3B]">
              {stats.total_students} registered students
            </span>
          </div>

          <div className="h-36 flex items-end gap-2 sm:gap-3 pt-4">
            {stats.daily_trend.map((day) => {
              const pct = Math.max(8, Math.round((day.revenue / maxDailyRev) * 100));
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full">
                  <div className="text-[10px] font-semibold text-[#6B4C3B]">
                    {day.revenue > 0 ? formatCurrency(day.revenue) : '—'}
                  </div>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      title={`${day.date}: ${day.orders} orders (${formatCurrency(day.revenue)})`}
                      style={{ height: `${day.revenue > 0 ? pct : 6}%` }}
                      className={`w-full rounded-t-lg transition-all ${
                        day.revenue > 0
                          ? 'bg-gradient-to-t from-[#E8601C] to-[#FF9B5E]'
                          : 'bg-[#EEDFCC]'
                      }`}
                    />
                  </div>
                  <div className="text-[10px] font-medium text-[#4A2E20]">{day.date}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Selling Items */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-5">
          <div className="flex items-center gap-2 font-bold text-sm text-[#2A1810] mb-4">
            <BarChart3 className="w-4 h-4 text-[#E8601C]" />
            Top Selling Canteen Dishes
          </div>

          {(!stats.top_items || stats.top_items.length === 0) ? (
            <p className="text-xs text-[#6B4C3B] py-8 text-center">
              Sales breakdown will appear as orders come in.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.top_items.map((item) => {
                const widthPct = Math.max(12, Math.round((item.units_sold / maxItemUnits) * 100));
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2A1810] truncate pr-2">
                        {item.name}
                      </span>
                      <span className="text-[#6B4C3B] shrink-0 font-medium">
                        {item.units_sold} sold • {formatCurrency(item.revenue)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F5E9DA] overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-[#2A1810]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
