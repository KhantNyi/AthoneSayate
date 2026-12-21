import { format, getDaysInMonth } from "date-fns";
import { ArrowLeftRight, TrendingDown, TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { currency, preciseCurrency } from "@athonesayate/shared/metrics";
import { compactCurrency } from "@/lib/helpers";
import { cumulativeSpending } from "@/lib/report-utils";
import { useApp } from "../app-context";
import { MonthPicker } from "./report-controls";

export function ReportComparison() {
  const {
    chart, monthlyReportMonth: first, monthlyCompareMonth: second,
    monthlyReportFilteredTx, monthlyCompareFilteredTx, monthlyReportDays,
    changeMonthlyReportMonth, setMonthlyCompareMonth, drillDownMonthlyReport,
    monthlyReportTotal, monthlyComparisonCompareTotal, monthlyComparisonDelta, monthlyComparisonDeltaPercent
  } = useApp();
  const delta = Math.round(monthlyComparisonDelta * 100) / 100;
  const series = [
    { month: first, key: "first", color: "rgb(var(--river))", total: monthlyReportTotal, values: cumulativeSpending(monthlyReportFilteredTx, monthlyReportDays) },
    { month: second, key: "second", color: "rgb(var(--amber))", total: monthlyComparisonCompareTotal, values: cumulativeSpending(monthlyCompareFilteredTx, getDaysInMonth(second)) }
  ];
  const days = Math.max(series[0].values.length, series[1].values.length);
  const data = Array.from({ length: days }, (_, i) => ({
    day: i + 1, first: series[0].values[i], second: series[1].values[i]
  }));
  const pair = format(first, "yyyy-MM") + format(second, "yyyy-MM");
  return (
    <section className="insight-panel flex flex-col">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-3">
        <MonthPicker label="First month" month={first} onChange={changeMonthlyReportMonth} dot="bg-river" />
        <button type="button" className="grid size-10 place-items-center rounded-lg hover:bg-ink/5 sm:border sm:border-ink/10"
          aria-label="Swap months" onClick={() => { changeMonthlyReportMonth(second); setMonthlyCompareMonth(first); }}>
          <ArrowLeftRight size={18} />
        </button>
        <MonthPicker label="Compare to" month={second} onChange={setMonthlyCompareMonth} dot="bg-amber" />
      </div>
      <div aria-live="polite" className="mb-2 mt-4 sm:my-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <strong key={delta} className="insight-amount">
            {delta === 0 ? "No change" : `${(Math.abs(delta) < 1 ? preciseCurrency : currency).format(Math.abs(delta))} ${delta < 0 ? "less" : "more"}`}
          </strong>
          {delta !== 0 && monthlyComparisonCompareTotal > 0 && (
            <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold ${delta > 0 ? "bg-coral/10 text-coral" : "bg-moss/10 text-moss"}`}>
              {delta > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              {Number(Math.abs(monthlyComparisonDeltaPercent).toFixed(1))}%
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-ink/65">Cumulative spending</p>
      </div>
      <div key={pair} className="chart-reveal h-36 min-w-0 grow sm:h-60">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={chart.grid} />
            <XAxis dataKey="day" ticks={[1, 7, 14, 21, days]} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={value => compactCurrency(Number(value))} width={54} axisLine={false} tickLine={false} />
            <Tooltip {...chart.tooltip} labelFormatter={day => `Day ${day}`} formatter={value => preciseCurrency.format(Number(value))} />
            {series.map(({ key, color, values, month }) => (
              <Line key={key} dataKey={key} name={format(month, "MMM yyyy")} type="monotone" stroke={color} isAnimationActive={false}
                dot={({ cx, cy, index }) => index === values.length - 1
                  ? <circle key={index} cx={cx} cy={cy} r={4} fill={color} /> : <g key={index} />} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1 border-t border-ink/10 pt-2">
        {series.map(({ key, month, total, color }) => (
          <button key={key} type="button" onClick={() => drillDownMonthlyReport({ month })}
            aria-label={`View all filtered expenses for ${format(month, "MMMM yyyy")}`}
            className="flex min-h-10 flex-wrap items-center justify-center gap-1 rounded-lg text-xs hover:bg-ink/5 sm:gap-2 sm:text-base">
            <span className="size-2 rounded-full sm:size-3" style={{ background: color }} />
            {format(month, first.getFullYear() === second.getFullYear() ? "MMM" : "MMM yy")}
            <strong className="break-all">{currency.format(total)}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
