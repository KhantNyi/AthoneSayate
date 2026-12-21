"use client";

import { FilterChips, MonthPicker, ReportControls } from "./report-controls";
import { ReportBreakdown } from "./report-breakdown";
import { ReportComparison } from "./report-comparison";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { addMonths, format, getDaysInMonth, parseISO } from "date-fns";
import { currency, preciseCurrency } from "@athonesayate/shared/metrics";
import { compactCurrency } from "@/lib/helpers";
import { useApp } from "../app-context";
import { CategoryIcon } from "../category-icon";

const reportButtonClass = "rounded-lg text-left transition hover:bg-river/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-river";

function activateChartTarget(event: KeyboardEvent<SVGGElement>, action: () => void) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    event.stopPropagation();
    action();
  }
}

function focusReportHeading(heading: HTMLElement | null) {
  if (!heading) return;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
}

function ReportDayDot({ cx, cy, payload, color, onSelect }: {
  cx?: number;
  cy?: number;
  payload?: { date: string; spent: number };
  color: string;
  onSelect: (date: string) => void;
}) {
  if (cx === undefined || cy === undefined || !payload) return <g />;
  const select = () => onSelect(payload.date);
  return (
    <g role="button" tabIndex={0} aria-label={`View expenses for ${format(parseISO(payload.date), "MMMM d, yyyy")}`}
      aria-describedby={`report-day-${payload.date}-amount`}
      data-report-day={payload.date} className="group cursor-pointer outline-none"
      onClick={(event) => { event.stopPropagation(); select(); }} onKeyDown={(event) => activateChartTarget(event, select)}>
      <desc id={`report-day-${payload.date}-amount`}>{preciseCurrency.format(payload.spent)} expenses</desc>
      <circle cx={cx} cy={cy} r={12} fill="transparent" className="group-focus-visible:stroke-river group-focus-visible:stroke-2" />
      <circle cx={cx} cy={cy} r={3} fill={color} className="group-hover:stroke-river group-hover:stroke-2" />
    </g>
  );
}

function ReportTrendBar({ x, y, width, height, payload, index = 0, color, selectedMonthKey, onSelect }: {
  index?: number;
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  payload?: { monthKey: string; expenses: number };
  color: string;
  selectedMonthKey: string;
  onSelect: (monthKey: string) => void;
}) {
  if (!payload) return <g />;
  const select = () => onSelect(payload.monthKey);
  const selected = payload.monthKey === selectedMonthKey;
  const barHeight = Math.max(Number(height) || 0, 0);
  return (
    <g role="button" tabIndex={0} aria-label={`Select ${format(parseISO(payload.monthKey), "MMMM yyyy")}`} aria-pressed={selected}
      aria-describedby={`report-month-${payload.monthKey}-amount`}
      data-report-month={payload.monthKey} data-report-target="bar" className="group cursor-pointer outline-none"
      onClick={(event) => { event.stopPropagation(); select(); }} onKeyDown={(event) => activateChartTarget(event, select)}>
      <desc id={`report-month-${payload.monthKey}-amount`}>{preciseCurrency.format(payload.expenses)} expenses</desc>
      <rect x={Number(x)} y={Number(y) - (barHeight === 0 ? 12 : 0)} width={Number(width)} height={Math.max(barHeight, 12)} rx={6}
        fill="transparent" className="group-focus-visible:stroke-river group-focus-visible:stroke-2" />
      {/* Recharts' own animation stays off so these targets are clickable at once;
          the visible bar grows in with CSS instead. */}
      <rect x={Number(x)} y={Number(y)} width={Number(width)} height={barHeight} rx={6} fill={color}
        style={{ animationDelay: `${index * 45}ms` }}
        className={`report-bar-fill group-hover:opacity-75 ${selected ? "fill-river" : ""}`} />
    </g>
  );
}

function ReportMonthTick({ x, y, payload, selectedMonthKey, onSelect }: {
  x?: number;
  y?: number;
  payload?: { value: string };
  selectedMonthKey: string;
  onSelect: (monthKey: string) => void;
}) {
  if (!payload) return <g />;
  const select = () => onSelect(payload.value);
  const selected = payload.value === selectedMonthKey;
  return (
    <g transform={`translate(${x},${y})`} role="button" tabIndex={0}
      aria-label={`Select ${format(parseISO(payload.value), "MMMM yyyy")}`} aria-pressed={selected}
      data-report-month={payload.value} data-report-target="label" className="group cursor-pointer outline-none"
      onClick={(event) => { event.stopPropagation(); select(); }} onKeyDown={(event) => activateChartTarget(event, select)}>
      <rect x={-22} y={0} width={44} height={24} rx={4} fill="transparent"
        className={`group-focus-visible:stroke-river group-focus-visible:stroke-2 ${selected ? "fill-river/10" : ""}`} />
      <text x={0} y={16} textAnchor="middle" fill="currentColor"
        className={`text-xs group-hover:fill-river ${selected ? "font-semibold text-river" : "text-ink/55"}`}>{format(parseISO(payload.value), "MMM")}</text>
    </g>
  );
}

function ReportStats() {
  const {
    monthlyReportMode, monthlyReportTotal, monthlyReportDays, monthlyReportFilteredTx, monthlyReportActiveDays,
    monthlyReportMonth, monthlyCompareMonth, monthlyCompareFilteredTx, monthlyComparisonCompareTotal
  } = useApp();
  const compare = monthlyReportMode === "compare";
  const compareDays = getDaysInMonth(monthlyCompareMonth);
  const stats = [
    ["Daily average", currency.format(monthlyReportTotal / monthlyReportDays), currency.format(monthlyComparisonCompareTotal / compareDays)],
    ["Transactions", monthlyReportFilteredTx.length, monthlyCompareFilteredTx.length],
    ["Active days", compare ? monthlyReportActiveDays : `${monthlyReportActiveDays}/${monthlyReportDays}`,
      new Set(monthlyCompareFilteredTx.map(tx => tx.occurredOn)).size]
  ];
  return (
    <section className="insight-panel insight-stats grid grid-cols-3 divide-x divide-ink/10">
      {stats.map(([label, value, other]) => (
        <div key={label} className="min-w-0 px-1.5 first:pl-0 last:pr-0 sm:px-5">
          <p className="text-[11px] font-medium text-ink/75 sm:text-sm">{label}</p>
          {compare ? (
            <div className="mt-1 grid gap-1 text-xs sm:flex sm:flex-wrap sm:gap-4 sm:text-sm">
              {[monthlyReportMonth, monthlyCompareMonth].map((month, i) => (
                <span key={i} className="flex flex-wrap items-center gap-1">
                  <span className={`size-2 rounded-full ${i ? "bg-amber" : "bg-river"}`} />
                  {format(month, "MMM")} <strong className="break-all">{i ? other : value}</strong>
                </span>
              ))}
            </div>
          ) : <strong className="mt-1 block break-all text-base sm:text-2xl">{value}</strong>}
        </div>
      ))}
    </section>
  );
}

export default function ReportsTab() {
  const {
    t, ui, chart, accounts, subcategories, displayCategories, categoryLabel,
    monthlyReportMonth, changeMonthlyReportMonth: changeMonth, monthlyReportMode,
    monthlyReportCategoryId, monthlyReportSubcategoryId, monthlyReportAccountId,
    monthlyReportRecurringFilter, monthlyReportQuery, monthlyReportSelectedDate,
    monthlyReportDetailTx, monthlyReportDetailTotal, monthlyReportDrilldownRequest, drillDownMonthlyReport,
    monthlyReportTotal, monthlyReportBudgetTotal, monthlyReportDaily, monthlyReportTrendSeries
  } = useApp();
  const [daily, setDaily] = useState(false);
  const remaining = monthlyReportBudgetTotal - monthlyReportTotal;
  const percent = monthlyReportBudgetTotal > 0 ? Math.round(monthlyReportTotal / monthlyReportBudgetTotal * 100) : null;
  const compare = monthlyReportMode === "compare";
  const transactionsHeading = useRef<HTMLHeadingElement>(null);
  const chartsHeading = useRef<HTMLHeadingElement>(null);
  const handledDrilldownRequest = useRef(monthlyReportDrilldownRequest);
  const selectionKey = [format(monthlyReportMonth, "yyyy-MM"), monthlyReportCategoryId, monthlyReportSubcategoryId,
    monthlyReportAccountId, monthlyReportRecurringFilter, monthlyReportQuery, monthlyReportSelectedDate].join("\u0000");
  const [pagination, setPagination] = useState({ selectionKey, count: 50 });
  const visibleCount = pagination.selectionKey === selectionKey ? pagination.count : 50;
  const visibleTransactions = monthlyReportDetailTx.slice(0, visibleCount);
  const selectedMonthKey = format(monthlyReportMonth, "yyyy-MM-dd");
  const selectTrendMonth = (monthKey: string) => changeMonth(parseISO(monthKey));
  useEffect(() => {
    setPagination({ selectionKey, count: 50 });
    if (handledDrilldownRequest.current === monthlyReportDrilldownRequest) return;
    handledDrilldownRequest.current = monthlyReportDrilldownRequest;
    focusReportHeading(transactionsHeading.current);
  }, [monthlyReportDrilldownRequest, selectionKey]);

  return (
    <div className="min-w-0">
      <h2 ref={chartsHeading} tabIndex={-1} className="sr-only">Expense breakdowns</h2>
      <div className="insight-board">
        <ReportControls />
        <div className={compare ? "insight-grid" : "insight-grid overview"}>
          {compare ? <ReportComparison /> : (
            <section className="insight-panel">
              <div className="grid grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-2 sm:gap-8">
                <button type="button" aria-label="Previous month" className="grid size-10 place-items-center rounded-lg border-ink/15 sm:border"
                  onClick={() => changeMonth(addMonths(monthlyReportMonth, -1))}><ChevronLeft size={18} /></button>
                <MonthPicker label="Month" month={monthlyReportMonth} onChange={changeMonth} />
                <button type="button" aria-label="Next month" className="grid size-10 place-items-center rounded-lg border-ink/15 sm:border"
                  onClick={() => changeMonth(addMonths(monthlyReportMonth, 1))}><ChevronRight size={18} /></button>
              </div>
              <div className="my-4 flex min-h-20 items-center justify-between gap-2 sm:my-6 sm:min-h-28">
                <div className="min-w-0">
                  <p className="text-sm text-ink/65 sm:text-base">Total spent</p>
                  <strong key={monthlyReportTotal} className="insight-amount">{currency.format(monthlyReportTotal)}</strong>
                  <p className="mt-1 text-xs text-ink/65 sm:text-sm">
                    {percent === null ? "No budget set" : <>
                      <strong className={remaining < 0 ? "text-coral" : "text-moss"}>
                        {currency.format(Math.abs(remaining))} {remaining < 0 ? "over" : "left"}
                      </strong> {remaining < 0 ? "on" : "of"} {currency.format(monthlyReportBudgetTotal)} budget
                    </>}
                  </p>
                </div>
                {percent !== null && (
                  <div className="relative grid size-20 shrink-0 place-items-center sm:size-28" aria-label={`${percent}% of budget used`}>
                    <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" fill="none" strokeWidth={11} aria-hidden>
                      <circle cx="50" cy="50" r="43" className="stroke-ink/15" />
                      <circle cx="50" cy="50" r="43" pathLength={100} strokeDasharray="100" strokeLinecap="round"
                        strokeDashoffset={100 - Math.min(percent, 100)} className={`budget-ring ${remaining < 0 ? "stroke-coral" : "stroke-river"}`} />
                    </svg>
                    <strong className="text-sm sm:text-xl">{percent > 999 ? "999%+" : `${percent}%`}</strong>
                  </div>
                )}
              </div>
              <div className="mb-2 flex items-center justify-between gap-2 border-t border-ink/10 pt-3">
                <h3 className="text-base sm:text-lg">{daily ? "Daily expenses" : "Spending trend"}</h3>
                <select aria-label="Spending trend period" className="h-9 rounded-lg border border-ink/10 px-2 text-xs"
                  value={daily ? "daily" : "months"} onChange={e => setDaily(e.target.value === "daily")}>
                  <option value="months">6 months</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              {daily ? (
                <div key={format(monthlyReportMonth, "yyyy-MM")} className="chart-reveal h-36 min-w-0 sm:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyReportDaily} margin={{ bottom: 4, left: -4, right: 12, top: 16 }}
                      onClick={(state) => {
                        const date = state?.activePayload?.[0]?.payload?.date;
                        if (typeof date === "string") drillDownMonthlyReport({ date });
                      }}>
                      <defs>
                        <linearGradient id="monthlyReportDailyGradient" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="5%" stopColor={chart.expense} stopOpacity={0.32} />
                          <stop offset="95%" stopColor={chart.expense} stopOpacity={0.03} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                      <XAxis dataKey="day" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => compactCurrency(Number(value))} width={52} />
                      <Tooltip formatter={(value) => preciseCurrency.format(Number(value))} {...chart.tooltip} />
                      <Area type="monotone" dataKey="spent" stroke={chart.expense} fill="url(#monthlyReportDailyGradient)" strokeWidth={3} isAnimationActive={false}
                        dot={<ReportDayDot color={chart.expense} onSelect={(date) => drillDownMonthlyReport({ date })} />}
                        activeDot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-36 min-w-0 sm:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyReportTrendSeries} margin={{ bottom: 4, left: -4, right: 8, top: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                      <XAxis dataKey="monthKey" tickLine={false} axisLine={false} interval={0}
                        tick={<ReportMonthTick selectedMonthKey={selectedMonthKey} onSelect={selectTrendMonth} />} />
                      <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => compactCurrency(Number(value))} width={52} />
                      <Tooltip formatter={(value) => preciseCurrency.format(Number(value))} labelFormatter={(label) => format(parseISO(String(label)), "MMMM yyyy")}
                        cursor={{ fill: chart.grid }} {...chart.tooltip} />
                      <Bar dataKey="expenses" fill={chart.expense} isAnimationActive={false}
                        shape={<ReportTrendBar color="rgb(var(--river) / 0.48)" selectedMonthKey={selectedMonthKey} onSelect={selectTrendMonth} />} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          )}
          <ReportBreakdown key={monthlyReportMode} />
          <ReportStats />
        </div>
      </div>
      {!compare && (
        <div role="region" aria-labelledby="report-transactions-title" className="liquid-panel mt-4 min-w-0 overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 px-3 py-3">
            <div className="min-w-0">
              <h3 id="report-transactions-title" ref={transactionsHeading} tabIndex={-1}
                className="scroll-mt-4 rounded text-sm font-semibold uppercase text-ink/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-river">
                {monthlyReportSelectedDate ? `${format(parseISO(monthlyReportSelectedDate), "MMM d, yyyy")} transactions` : `${format(monthlyReportMonth, "MMMM yyyy")} transactions`}
              </h3>
              <p role="status" className="mt-1 text-xs font-semibold text-ink/45">{monthlyReportDetailTx.length} entries · {preciseCurrency.format(monthlyReportDetailTotal)} total expenses</p>
            </div>
            <button type="button" onClick={() => focusReportHeading(chartsHeading.current)} className={`${reportButtonClass} min-h-9 px-2 text-xs font-semibold text-river`}>Back to charts</button>
          </div>
          <div className="px-3"><FilterChips details /></div>
          <div className="divide-y divide-ink/10 md:hidden">
            {visibleTransactions.map((tx) => {
              const category = displayCategories.find((item) => item.id === tx.categoryId);
              const subcategory = subcategories.find((item) => item.id === tx.subcategoryId);
              const account = accounts.find((item) => item.id === tx.accountId);

              return (
                <article key={tx.id} className="grid gap-2 px-3 py-3 text-sm">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-semibold text-ink"><CategoryIcon name={category?.name} icon={category?.icon} color={category?.color} />{categoryLabel(category?.name) ?? t.uncategorized}{subcategory ? ` / ${subcategory.name}` : ""}</p>
                      <p className="text-xs text-ink/45">{format(parseISO(tx.occurredOn), "MMM d")} - {account?.name ?? "-"}</p>
                    </div>
                    <strong className="shrink-0 text-right text-coral">-{preciseCurrency.format(tx.amount)}</strong>
                  </div>
                  <p className="truncate text-xs text-ink/55">{tx.notes || tx.merchant || "-"}</p>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-[760px] w-full text-left text-sm">
              <thead className="bg-ink/[0.03] text-xs uppercase text-ink/45">
                <tr>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Category</th>
                  <th className="px-3 py-2 font-semibold">Account</th>
                  <th className="px-3 py-2 font-semibold">Note</th>
                  <th className="px-3 py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {visibleTransactions.map((tx) => {
                  const category = displayCategories.find((item) => item.id === tx.categoryId);
                  const subcategory = subcategories.find((item) => item.id === tx.subcategoryId);
                  const account = accounts.find((item) => item.id === tx.accountId);

                  return (
                    <tr key={tx.id} className="border-t border-ink/10">
                      <td className="px-3 py-2 text-ink/65">{format(parseISO(tx.occurredOn), "MMM d")}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <CategoryIcon name={category?.name} icon={category?.icon} color={category?.color} />
                          <span className="truncate">{categoryLabel(category?.name) ?? t.uncategorized}{subcategory ? ` / ${subcategory.name}` : ""}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2 text-ink/65">{account?.name ?? "-"}</td>
                      <td className="max-w-[260px] truncate px-3 py-2 text-ink/55">{tx.notes || tx.merchant || "-"}</td>
                      <td className="px-3 py-2 text-right font-semibold text-coral">-{preciseCurrency.format(tx.amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {monthlyReportDetailTx.length === 0 ? <p className="px-3 py-4 text-sm text-ink/45">{ui.noExpenseTransactions}</p> : null}
          {monthlyReportDetailTx.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 px-3 py-3">
              <span className="text-xs text-ink/45">Showing {visibleTransactions.length} of {monthlyReportDetailTx.length} entries</span>
              {visibleCount < monthlyReportDetailTx.length ? (
                <button type="button" onClick={() => setPagination({ selectionKey, count: visibleCount + 50 })}
                  className={`${reportButtonClass} min-h-11 border border-river/20 px-4 text-sm font-semibold text-river`}>Show more</button>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
