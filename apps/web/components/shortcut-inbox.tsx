"use client";

import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronUp, Ellipsis, Landmark, Layers, LayoutGrid, Trash2 } from "lucide-react";
import { frequentCategories, frequentSubcategories, preciseCurrency } from "@athonesayate/shared/metrics";
import { useApp } from "./app-context";
import { CategoryIcon } from "./category-icon";
import { Mascot } from "./companion";
import { Modal } from "./modal";

const bangkok = { timeZone: "Asia/Bangkok" };
const day = new Intl.DateTimeFormat("en-GB", bangkok);
const time = new Intl.DateTimeFormat("en-GB", { ...bangkok, hour: "2-digit", minute: "2-digit" });

function importTime(timestamp: string, my: boolean) {
  const received = new Date(timestamp);
  const date = day.format(received) === day.format(new Date())
    ? (my ? "ယနေ့" : "Today")
    : received.toLocaleDateString(my ? "my" : "en-GB", { ...bangkok, day: "numeric", month: "short" });
  return date + ", " + time.format(received);
}

const tile = "flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-ink/[.05] px-1.5 py-2 text-xs font-medium transition hover:bg-ink/10 disabled:opacity-50";
const symbol = "grid size-9 place-items-center rounded-xl";

export function ShortcutInbox() {
  const { language, t, transactions, accounts, displayCategories, subcategories, categoryLabel, categorizeImport,
    savingTransactionId, deleteTransaction, chooseTab } = useApp();
  const [currentId, setCurrentId] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [categoryId, setCategoryId] = useState("");
  const [tileOrder, setTileOrder] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [menu, setMenu] = useState<"options" | "confirm" | null>(null);
  const [lastPick, setLastPick] = useState<{ id: string; categoryId: string; subcategoryId?: string } | null>(null);
  const pending = useMemo(() => transactions
    .filter(tx => tx.shortcutReceivedAt && tx.type === "expense" && !tx.categoryId)
    .sort((a, b) => Date.parse(b.shortcutReceivedAt!) - Date.parse(a.shortcutReceivedAt!)), [transactions]);
  const categories = useMemo(() => {
    if (!pending.length) return [];
    if (!tileOrder.length) return frequentCategories(displayCategories, transactions, "expense");
    // Keep targets in place while reviewing a stack, even as usage counts change.
    const order = new Map(tileOrder.map((id, i) => [id, i]));
    return displayCategories.filter(category => category.kind === "expense")
      .sort((a, b) => (order.get(a.id) ?? order.size) - (order.get(b.id) ?? order.size));
  }, [displayCategories, transactions, pending.length, tileOrder]);

  useEffect(() => {
    if (!lastPick) return;
    const timer = window.setTimeout(() => setLastPick(null), 12000);
    return () => window.clearTimeout(timer);
  }, [lastPick]);

  const my = language === "my";
  const busy = !!savingTransactionId;
  const saved = lastPick && transactions.find(tx =>
    tx.id === lastPick.id && tx.categoryId === lastPick.categoryId && tx.subcategoryId === lastPick.subcategoryId
  );
  const savedCategory = saved && displayCategories.find(category => category.id === saved.categoryId);
  const savedSubcategory = saved && subcategories.find(item => item.id === saved.subcategoryId);
  const feedback = saved && savedCategory && (
    <div className="flex items-center gap-2 px-4 text-sm font-medium">
      <CheckCircle2 size={18} className="shrink-0 text-moss" aria-hidden />
      <span role="status" className="min-w-0 truncate">
        {preciseCurrency.format(saved.amount)} · {categoryLabel(savedCategory.name)}{savedSubcategory && ` / ${savedSubcategory.name}`}
      </span>
      <button type="button" disabled={busy} className="ml-auto min-h-11 shrink-0 px-2 font-semibold text-river"
        onClick={async () => {
          if (await categorizeImport(saved, null)) {
            setCurrentId(saved.id);
            setCategoryId("");
            setLastPick(null);
            setExpanded(false);
          }
        }}>
        {my ? "ပြန်ဖြုတ်ရန်" : "Undo"}
      </button>
    </div>
  );

  if (!pending.length) return feedback ? (
    <section className="min-w-0 rounded-2xl border border-ink/10 bg-white py-2 shadow-soft">
      <h2 className="px-4 pt-1 font-semibold">{my ? "အားလုံး ခွဲပြီးပါပြီ" : "All caught up"}</h2>
      {feedback}
    </section>
  ) : null;

  const index = Math.max(0, pending.findIndex(tx => tx.id === currentId));
  const tx = pending[index];
  const selected = tx.id === currentId && categories.find(category => category.id === categoryId);
  const choices = selected ? frequentSubcategories(subcategories, transactions, selected.id) : [];
  const choosingSubcategory = selected && choices.length > 0;
  const account = accounts.find(item => item.id === tx.accountId);
  const amount = preciseCurrency.format(tx.amount);
  const hasMore = categories.length > 6;
  const ExpandIcon = expanded ? ChevronUp : LayoutGrid;

  function advance() {
    setCurrentId(pending.length > 1 ? pending[(index + 1) % pending.length].id : "");
    setCategoryId("");
    if (pending.length === 1) setTileOrder([]);
    setExpanded(false);
  }

  async function savePick(categoryId: string, subcategoryId?: string) {
    if (await categorizeImport(tx, categoryId, subcategoryId, notes[tx.id]?.trim())) {
      setNotes(current => {
        const next = { ...current };
        delete next[tx.id];
        return next;
      });
      if (!tileOrder.length && pending.length > 1) setTileOrder(categories.map(item => item.id));
      setLastPick({ id: tx.id, categoryId, subcategoryId });
      advance();
    }
  }

  return (
    <section className={`relative isolate min-w-0 text-ink ${pending.length > 1 ? "mb-3" : ""}`} aria-label={my ? "အမျိုးအစား ရွေးရန်" : "Categorize imported expenses"}>
      {pending.length > 2 && <div aria-hidden className="absolute -bottom-3 inset-x-6 h-10 rounded-3xl border border-ink/10 bg-paper" />}
      {pending.length > 1 && <div aria-hidden className="absolute -bottom-1.5 inset-x-3 h-10 rounded-3xl border border-ink/10 bg-white" />}
      <div className="relative overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-soft">
        <div className="md:grid md:grid-cols-[40%_1fr]">
          <div className="import-summary flex min-w-0 flex-col px-4 pb-4 pt-1 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2>
                <span className="flex items-center gap-2 text-xs font-semibold text-amber">
                  <Layers size={17} aria-hidden />
                  {my ? "အမျိုးအစား ရွေးရန် " + pending.length + " ခု" : pending.length + " to categorize"}
                </span>
              </h2>
              <button type="button" aria-label={my ? "အသုံးစရိတ် ရွေးချယ်စရာများ" : "Expense options"} aria-haspopup="dialog"
                disabled={busy} onClick={() => { setCurrentId(tx.id); setMenu("options"); }}
                className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink/65 hover:bg-ink/5">
                <Ellipsis size={20} aria-hidden />
              </button>
            </div>
            <div className="my-auto flex items-center justify-between gap-1">
              <div className="min-w-0" aria-live="polite" aria-atomic="true">
                <strong className="import-amount tnum block font-display font-semibold leading-tight tracking-tight"
                  style={{ "--amount-length": amount.length } as CSSProperties}>
                  {preciseCurrency.formatToParts(tx.amount).map(({ type, value }, position) => (
                    <span key={position} className={type === "currency" ? "text-[.78em]" : type === "decimal" || type === "fraction" ? "text-[.68em] text-ink/70" : undefined}>{value}</span>
                  ))}
                </strong>
                <p className="mt-1 text-xs leading-relaxed text-ink/65 [overflow-wrap:anywhere]">
                  <Landmark size={14} className="mr-1 inline-block align-text-bottom" aria-hidden />
                  {account?.name ?? "iOS Shortcuts"} · <time dateTime={tx.shortcutReceivedAt}>{importTime(tx.shortcutReceivedAt!, my)}</time>
                </p>
              </div>
              <Mascot mood="proud" size={92} className="-mt-4 w-[clamp(4rem,23vw,5.75rem)]" />
            </div>
            <input key={tx.id} disabled={busy} value={notes[tx.id] ?? tx.notes ?? ""}
              placeholder={t.optionalNote} aria-label={t.optionalNote}
              onChange={event => {
                const value = event.target.value;
                setCurrentId(tx.id);
                setNotes(current => ({ ...current, [tx.id]: value }));
              }}
              className="mt-3 h-11 w-full rounded-xl border border-ink/10 bg-white px-3 text-base focus:border-river focus:outline-none" />
          </div>
          <div className="mx-4 min-w-0 border-t border-ink/10 pb-4 md:mx-0 md:border-l md:border-t-0 md:px-5 md:py-3">
            <div className="flex min-h-14 items-center justify-between gap-2">
              <h3 aria-live="polite" className="font-display text-base font-semibold">
                {choosingSubcategory
                  ? (my ? "အမျိုးအစားခွဲ ရွေးပါ" : "Choose a subcategory")
                  : (my ? "ဘာအတွက် သုံးခဲ့တာလဲ။" : "What was this for?")}
              </h3>
              {pending.length > 1 && (
                <button type="button" disabled={busy} onClick={advance} className="flex min-h-11 shrink-0 items-center gap-1 px-1 text-sm font-medium text-river">
                  {my ? "နောက်တစ်ခု" : "Skip"} <ArrowRight size={15} aria-hidden />
                </button>
              )}
            </div>
            {choosingSubcategory ? (
              <div className="grid grid-cols-2 gap-2" aria-busy={busy}>
                <button type="button" disabled={busy} onClick={() => setCategoryId("")}
                  className="col-span-full flex min-h-11 items-center gap-2 text-left text-sm font-semibold text-river">
                  <ArrowLeft size={16} className="shrink-0" aria-hidden />
                  <span className="sr-only">{my ? "အမျိုးအစား ပြောင်းရန်" : "Change category"}</span>
                  <span className="[overflow-wrap:anywhere]">{categoryLabel(selected.name)}</span>
                </button>
                {choices.map(item => (
                  <button type="button" key={item.id} disabled={busy} onClick={() => savePick(selected.id, item.id)}
                    className="min-h-12 rounded-2xl bg-ink/[.05] px-2 py-2 text-sm font-medium transition [overflow-wrap:anywhere] hover:bg-ink/10 disabled:opacity-50">
                    {item.name}
                  </button>
                ))}
                <button type="button" disabled={busy} onClick={() => savePick(selected.id)}
                  className="col-span-full min-h-11 text-sm font-medium text-ink/65">
                  {my ? "အမျိုးအစားခွဲ မသတ်မှတ်ပါ" : "No subcategory"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2" aria-busy={busy}>
                {(hasMore && !expanded ? categories.slice(0, 5) : categories).map(category => (
                  <button type="button" key={category.id} disabled={busy} className={tile}
                    onClick={() => {
                      if (subcategories.some(item => item.categoryId === category.id)) {
                        setCurrentId(tx.id);
                        setCategoryId(category.id);
                      } else {
                        void savePick(category.id);
                      }
                    }}>
                    <span className={symbol + " import-symbol"} style={{ "--category-color": category.color } as CSSProperties}>
                      <CategoryIcon name={category.name} icon={category.icon} bare size="md" />
                    </span>
                    <span className="max-w-full [overflow-wrap:anywhere]">{categoryLabel(category.name)}</span>
                  </button>
                ))}
                {hasMore && (
                  <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className={tile}>
                    <span className={symbol + " bg-ink/5 text-ink/65"}><ExpandIcon size={19} aria-hidden /></span>
                    {expanded ? (my ? "လျှော့ပြရန်" : "Less") : (my ? "အားလုံး" : "More")}
                  </button>
                )}
                {!categories.length && (
                  <button type="button" className="col-span-full min-h-11 text-sm font-medium text-river" onClick={() => chooseTab("settings")}>
                    {my ? "အမျိုးအစား ထည့်ရန်" : "Add an expense category"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        {feedback && <div className="border-t border-ink/10">{feedback}</div>}
      </div>
      <Modal open={!!menu} onClose={() => setMenu(null)} labelledBy="import-options-title">
        <div className="liquid-sheet grid w-full max-w-sm gap-2 rounded-2xl border p-5 shadow-lift">
          <h2 id="import-options-title" className="mb-2 text-center text-lg font-semibold">
            {menu === "confirm" ? (my ? amount + " ကို ဖျက်မလား။" : "Remove " + amount + " from spending?") : amount}
          </h2>
          <button type="button" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-coral/10 font-medium text-coral"
            onClick={() => {
              if (menu !== "confirm") return setMenu("confirm");
              setMenu(null);
              advance();
              void deleteTransaction(tx.id);
            }}>
            <Trash2 size={18} aria-hidden />
            {menu === "confirm" ? (my ? "ဖျက်မည်" : "Yes, remove") : (my ? "အသုံးစရိတ်မှ ဖျက်ရန်" : "Remove from spending")}
          </button>
          <button type="button" className="min-h-12 rounded-xl bg-ink/5 font-medium" onClick={() => setMenu(null)}>
            {my ? "မလုပ်တော့ပါ" : "Cancel"}
          </button>
        </div>
      </Modal>
    </section>
  );
}
