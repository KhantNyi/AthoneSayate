import { useEffect, useRef } from "react";
import { format, parseISO } from "date-fns";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { NO_SUBCATEGORY } from "@/lib/report-utils";
import { useApp } from "../app-context";
import { DataExportButton } from "../data-export-button";
import { Modal } from "../modal";

export function MonthPicker({ month, label, onChange, dot }: {
  month: Date;
  label: string;
  onChange: (month: Date) => void;
  dot?: string;
}) {
  return (
    <label className="relative flex h-10 min-w-0 items-center justify-center gap-1 rounded-lg border border-ink/15 px-1 text-xs font-medium focus-within:ring-2 focus-within:ring-river sm:gap-2 sm:px-3 sm:text-sm">
      {dot && <span className={`size-2 shrink-0 rounded-full sm:size-3 ${dot}`} />}
      <span className={dot ? "hidden sm:inline" : ""}>{format(month, "MMMM yyyy")}</span>
      {dot && <span className="sm:hidden">{format(month, "MMM yyyy")}</span>}
      <ChevronDown size={15} className="shrink-0" />
      <input type="month" aria-label={label} value={format(month, "yyyy-MM")}
        className="absolute inset-0 h-full w-full min-w-0 cursor-pointer opacity-0"
        onClick={event => {
          // Open from anywhere on the label, including outside the native calendar glyph.
          const input = event.currentTarget;
          if (input.type !== "month" || !input.showPicker) return;
          try {
            input.showPicker();
            event.preventDefault();
          } catch {
            // Leave native input handling intact when the browser disallows a picker.
          }
        }}
        onChange={event => {
          if (/^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) onChange(parseISO(`${event.target.value}-01`));
        }} />
    </label>
  );
}

export function FilterChips({ details = false }: { details?: boolean }) {
  const { monthlyReportFilterChips, removeMonthlyReportFilter, clearMonthlyReportFilters } = useApp();
  const chips = monthlyReportFilterChips.filter(chip => details || chip.key !== "date");
  if (!chips.length) return null;
  return (
    <div className="flex min-w-0 flex-wrap gap-2 py-2" aria-label="Active report filters">
      {chips.map(chip => (
        <button key={chip.key} type="button" onClick={() => removeMonthlyReportFilter(chip.key)} aria-label={`Remove ${chip.label} filter`}
          className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-lg bg-river/10 px-2 text-xs font-semibold text-river">
          <span className="truncate">{chip.label}</span><X size={12} className="shrink-0" />
        </button>
      ))}
      <button type="button" onClick={clearMonthlyReportFilters} className="min-h-9 px-2 text-xs font-semibold text-ink/65">Clear filters</button>
    </div>
  );
}

export function ReportControls() {
  const {
    accounts, displayCategories, categoryLabel, monthlyReportMonth, monthlyCompareMonth,
    monthlyReportMode, setMonthlyReportMode, monthlyReportCategoryId, setMonthlyReportCategoryId,
    monthlyReportSubcategoryId, setMonthlyReportSubcategoryId, monthlyReportAccountId, setMonthlyReportAccountId,
    monthlyReportRecurringFilter, setMonthlyReportRecurringFilter, monthlyReportQuery, setMonthlyReportQuery,
    monthlyReportFiltersOpen, setMonthlyReportFiltersOpen, clearMonthlyReportFilters,
    monthlyReportSubcategories, reportSearchOpen, removeMonthlyReportFilter
  } = useApp();
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (reportSearchOpen) search.current?.focus();
  }, [reportSearchOpen]);

  return (
    <>
      <div className="contents md:mb-4 md:flex md:items-center md:gap-2">
        <div className="insight-segments flex w-full md:mr-auto md:w-auto">
          {(["overview", "compare"] as const).map(mode => (
            <button key={mode} type="button" aria-pressed={monthlyReportMode === mode} onClick={() => {
              if (mode === "compare") removeMonthlyReportFilter("date");
              setMonthlyReportMode(mode);
            }} className="h-8 flex-1 px-4 text-sm md:flex-none">
              {mode === "overview" ? "Overview" : "Compare"}
            </button>
          ))}
        </div>
        <label className={`relative min-w-0 flex-1 md:block md:max-w-xs ${reportSearchOpen ? "block" : "hidden"}`}>
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/50" size={17} />
          <input ref={search} type="text" value={monthlyReportQuery} onChange={(event) => setMonthlyReportQuery(event.target.value)}
            className="h-11 w-full min-w-0 rounded-lg border border-ink/10 pl-10 pr-2 text-sm"
            placeholder="Search expenses" aria-label="Search monthly expenses" />
        </label>
        <button type="button" onClick={() => setMonthlyReportFiltersOpen(true)}
          className="hidden h-11 items-center gap-2 rounded-lg border border-ink/15 px-3 text-sm font-medium md:inline-flex">
          <SlidersHorizontal size={16} /> Filters
        </button>
        <div className="order-last self-end md:self-auto"><DataExportButton /></div>
      </div>
      <FilterChips />
      <Modal open={monthlyReportFiltersOpen} onClose={() => setMonthlyReportFiltersOpen(false)} labelledBy="report-filters-title">
        <div className="liquid-sheet liquid-scroll w-full max-w-lg overflow-y-auto rounded-t-2xl border p-5 sm:rounded-2xl">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 id="report-filters-title" className="text-base font-semibold">Report filters</h3>
              <p className="text-xs text-ink/45">{format(monthlyReportMonth, "MMM yyyy")}{monthlyReportMode === "compare" && ` vs ${format(monthlyCompareMonth, "MMM yyyy")}`}</p>
            </div>
            <button
              type="button"
              aria-label="Close report filters"
              onClick={() => setMonthlyReportFiltersOpen(false)}
              className="grid size-10 place-items-center rounded-lg text-ink/45"
            >
              <X size={18} />
            </button>
          </div>
          <div className="grid gap-3">
            <label className="grid gap-1 text-sm font-medium text-ink/55">
              Category
              <select
                value={monthlyReportCategoryId}
                onChange={(event) => {
                  setMonthlyReportCategoryId(event.target.value);
                  setMonthlyReportSubcategoryId("all");
                }}
                className="h-11 w-full rounded-lg border border-ink/10 bg-white px-3 text-sm text-ink"
              >
                <option value="all">All categories</option>
                {displayCategories.filter((category) => category.kind === "expense").map((category) => (
                  <option key={category.id} value={category.id}>{categoryLabel(category.name)}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink/55">
              Subcategory
              <select
                value={monthlyReportSubcategoryId}
                onChange={(event) => setMonthlyReportSubcategoryId(event.target.value)}
                className="h-11 w-full rounded-lg border border-ink/10 bg-white px-3 text-sm text-ink"
              >
                <option value="all">All subcategories</option>
                <option value={NO_SUBCATEGORY}>No subcategory</option>
                {monthlyReportSubcategories.map((subcategory) => (
                  <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink/55">
              Account
              <select
                value={monthlyReportAccountId}
                onChange={(event) => setMonthlyReportAccountId(event.target.value)}
                className="h-11 w-full rounded-lg border border-ink/10 bg-white px-3 text-sm text-ink"
              >
                <option value="all">All accounts</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </select>
            </label>
            <div className="grid gap-1 text-sm font-medium text-ink/55">
              Entries
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-ink/10 bg-white p-1">
                {([
                  ["all", "All"],
                  ["recurring", "Recurring"],
                  ["manual", "Manual"]
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMonthlyReportRecurringFilter(value)}
                    className={`h-9 rounded-md text-xs font-semibold transition ${
                      monthlyReportRecurringFilter === value ? "bg-river text-bright" : "text-ink/55"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={clearMonthlyReportFilters}
                className="h-11 rounded-lg border border-ink/10 bg-white px-4 text-sm font-semibold text-ink/60"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setMonthlyReportFiltersOpen(false)}
                className="h-11 rounded-lg bg-river px-4 text-sm font-semibold text-bright"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
