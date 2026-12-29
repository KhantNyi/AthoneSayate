import { compareReportSpending } from "@/lib/report-utils";
import { percentDelta } from "@/lib/helpers";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ChevronDown, ChevronRight } from "lucide-react";
import { currency, preciseCurrency } from "@athonesayate/shared/metrics";
import { useApp } from "../app-context";
import { CategoryIcon, categoryAccent } from "../category-icon";

const groups = ["Categories", "Subcategories", "Accounts"] as const;

export function ReportBreakdown() {
  const {
    categoryLabel, ui, monthlyReportMode, monthlyReportCategoryRows, monthlyReportSubcategoryRows,
    monthlyReportAccountRows, monthlyReportFilteredTx, monthlyCompareFilteredTx,
    displayCategories, subcategories, monthlyReportCategoryId,
    monthlyReportMonth, monthlyCompareMonth, drillDownMonthlyReport
  } = useApp();
  const [group, setGroup] = useState<typeof groups[number]>("Categories");
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<string>();
  const compare = monthlyReportMode === "compare";
  const rows = group === "Categories" ? monthlyReportCategoryRows
    : group === "Accounts" ? monthlyReportAccountRows : monthlyReportSubcategoryRows;
  const [comparisonGroup, setComparisonGroup] = useState<"Categories" | "Subcategories">();
  const bySubcategory = comparisonGroup ? comparisonGroup === "Subcategories" : monthlyReportCategoryId !== "all";
  const monthlyReportComparisonRows = useMemo(() => compare ? compareReportSpending(
    monthlyReportFilteredTx, monthlyCompareFilteredTx, displayCategories, subcategories, bySubcategory
  ) : [], [compare, monthlyReportFilteredTx, monthlyCompareFilteredTx, displayCategories, subcategories, bySubcategory]);
  const monthlyComparisonMaxSpend = Math.max(...monthlyReportComparisonRows.map(row => Math.max(row.currentSpent, row.compareSpent)), 1);
  const leader = monthlyReportComparisonRows[0];
  const count = compare ? monthlyReportComparisonRows.length : rows.length;
  const limit = expanded ? count : 5;

  return (
    <section className="insight-panel insight-breakdown" data-expanded={expanded || !!detail}>
      <div className="flex items-center justify-between gap-2">
        {compare ? <h3 className="text-base sm:text-xl">What changed</h3> : (
          <>
            <h3 className="hidden text-xl sm:block">Top {group.toLowerCase()}</h3>
            <label className="relative inline-flex items-center gap-1 font-semibold focus-within:ring-2 focus-within:ring-river sm:hidden">
              Top {group.toLowerCase()} <ChevronDown size={15} />
              <select aria-label="Breakdown" value={group} className="absolute inset-0 w-full opacity-0"
                onChange={event => { setGroup(event.target.value as typeof group); setExpanded(false); }}>
                {groups.map(item => <option key={item}>{item}</option>)}
              </select>
            </label>
          </>
        )}
        {count > (compare ? 4 : 3) && (
          <button type="button" className={`inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-medium sm:text-sm ${count <= 5 ? "sm:hidden" : ""}`}
            aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? "Show less" : "See all"} <ChevronRight size={15} className={expanded ? "-rotate-90" : ""} />
          </button>
        )}
      </div>
      {compare ? (
        <>
          <div className="insight-segments mt-2 flex">
            {(["Categories", "Subcategories"] as const).map(item => (
              <button type="button" key={item} aria-pressed={bySubcategory === (item === "Subcategories")}
                onClick={() => { setComparisonGroup(item); setExpanded(false); setDetail(undefined); }}
                className="h-9 grow px-1 text-xs">
                {item}
              </button>
            ))}
          </div>
          {leader && <p className="mb-1 mt-1 break-words text-sm text-ink/70 sm:mb-4">
          {Math.abs(leader.deltaAmount) < 0.005 ? (bySubcategory ? "Spending was the same in each subcategory." : "Spending was the same in each category.")
            : `${bySubcategory ? categoryLabel(leader.category.name) + " / " + leader.name : categoryLabel(leader.name)} made the biggest difference.`}
          </p>}
        </>
      ) : (
        <div className="insight-segments mt-3 hidden sm:flex">
          {groups.map(item => (
            <button type="button" key={item} aria-pressed={group === item}
              onClick={() => { setGroup(item); setExpanded(false); }}
              className="h-8 grow px-0.5 text-[11px] sm:px-1 sm:text-xs">
              {item}
            </button>
          ))}
        </div>
      )}
      <div className={`mt-1 divide-y divide-ink/10 ${expanded ? "" : "insight-preview"}`}>
        {!compare && rows.slice(0, limit).map(row => {
          const account = group === "Accounts";
          const subcategory = "categoryName" in row;
          const iconName = subcategory ? row.categoryName : row.name;
          const icon = "icon" in row ? row.icon : undefined;
          const name = group === "Categories" ? categoryLabel(row.name) : row.name;
          return (
            <button key={row.id} type="button" className="insight-row"
              onClick={() => drillDownMonthlyReport(account ? { accountId: row.id } : subcategory
                ? { categoryId: row.categoryId, subcategoryId: row.id } : { categoryId: row.id })}
              aria-label={`View ${name}${account ? " account" : ""} expenses`}>
              {account ? <span className="mx-2 size-4 rounded-full" style={{ background: row.color }} />
                : <CategoryIcon size="lg" name={iconName} color={row.color} icon={icon} />}
              <span className="min-w-0">
                <span className="block truncate">{name}</span>
                {"count" in row && <span className="block truncate text-xs text-ink/60">
                  {subcategory && `${categoryLabel(row.categoryName)} · `}{row.count} entries
                </span>}
                <span className="insight-bar mt-1.5" style={{
                  width: `${100 * row.spent / rows[0].spent}%`,
                  background: account ? row.color : categoryAccent(iconName, icon, row.color)
                }} />
              </span>
              <strong>{currency.format(row.spent)}</strong>
              <ChevronRight size={15} />
            </button>
          );
        })}
        {compare && monthlyReportComparisonRows.slice(0, limit).map(row => {
          const delta = Math.round(row.deltaAmount * 100) / 100;
          const parent = categoryLabel(row.category.name);
          const deltaPercent = percentDelta(row.currentSpent, row.compareSpent);
          const open = detail === row.id;
          return (
            <div key={row.id}>
              <button type="button" aria-expanded={open} className="insight-row"
                onClick={() => setDetail(open ? undefined : row.id)}>
                <CategoryIcon size="lg" name={row.category.name} icon={row.category.icon} color={row.category.color} />
                <span className="min-w-0">
                  <span className="block truncate">{bySubcategory ? row.name : parent}</span>
                  {bySubcategory && <span className="block truncate text-xs text-ink/60">{parent}</span>}
                  <span className="insight-bar mt-1 bg-river" style={{ width: `${100 * row.currentSpent / monthlyComparisonMaxSpend}%` }} />
                  <span className="insight-bar mt-1 bg-amber" style={{ width: `${100 * row.compareSpent / monthlyComparisonMaxSpend}%` }} />
                </span>
                <strong className={delta > 0 ? "text-coral" : delta < 0 ? "text-moss" : ""}>
                  {delta > 0 ? "+" : delta < 0 ? "−" : ""}{(Math.abs(delta) < 1 && delta ? preciseCurrency : currency).format(Math.abs(delta))}
                </strong>
                <ChevronRight size={15} className={open ? "rotate-90" : ""} />
              </button>
              {open && (
                <div className="grid grid-cols-2 gap-2 pb-3">
                  {[monthlyReportMonth, monthlyCompareMonth].map((month, i) => (
                    <button key={i} type="button" className="min-w-0 rounded-lg border border-ink/10 p-2 text-xs hover:bg-ink/5"
                      onClick={() => drillDownMonthlyReport({ month, categoryId: row.category.id, subcategoryId: row.subcategoryId })}
                      aria-label={`View ${bySubcategory ? parent + " / " + row.name : parent} expenses for ${format(month, "MMMM yyyy")}`}>
                      <span className={i ? "text-amber" : "text-river"}>{format(month, "MMM yyyy")}</span>
                      <strong className="block break-words">{preciseCurrency.format(i ? row.compareSpent : row.currentSpent)}</strong>
                    </button>
                  ))}
                  {row.compareSpent > 0 && <p className="col-span-2 text-center text-xs text-ink/65">
                    {deltaPercent > 0 ? "+" : ""}{deltaPercent.toFixed(1)}% vs {format(monthlyCompareMonth, "MMM yyyy")}
                  </p>}
                </div>
              )}
            </div>
          );
        })}
        {!count && <p className="py-6 text-sm text-ink/60">{ui.noSpendingRecorded}</p>}
      </div>
    </section>
  );
}
