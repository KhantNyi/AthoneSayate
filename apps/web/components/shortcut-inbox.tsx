"use client";

import { useState } from "react";
import { frequentCategories, preciseCurrency } from "@athonesayate/shared/metrics";
import { useApp } from "./app-context";
import { CategoryIcon } from "./category-icon";

export function ShortcutInbox() {
  const { t, language, transactions, accounts, displayCategories, categoryLabel, categorizeImport,
    savingTransactionId, deleteTransaction, chooseTab } = useApp();
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const pending = transactions.filter(tx => tx.shortcutReceivedAt && tx.type === "expense" && !tx.categoryId)
    .sort((a, b) => Date.parse(b.shortcutReceivedAt!) - Date.parse(a.shortcutReceivedAt!));
  if (!pending.length) return null;
  const tx = pending[index % pending.length];
  const categories = frequentCategories(displayCategories, transactions, "expense");
  const my = language === "my";
  const received = new Date(tx.shortcutReceivedAt!).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok"
  });
  const amount = preciseCurrency.format(tx.amount);
  const account = accounts.find(item => item.id === tx.accountId);

  return (
    <section className="min-w-0 rounded-2xl border border-river/20 bg-white p-4" aria-label="iOS Shortcuts">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-river">{t.uncategorized} · {pending.length}</h2>
        {pending.length > 1 && <button type="button" disabled={!!savingTransactionId}
          onClick={() => setIndex(index + 1)} className="min-h-10 shrink-0 px-2 text-sm font-medium text-ink/65">
          {my ? "နောက်တစ်ခု" : "Skip"} →
        </button>}
      </div>
      <div aria-live="polite" className="mt-2">
        <strong className="tnum text-xl text-ink">{amount}</strong>
        <p className="text-sm text-ink/65">{account?.name} · {my ? "ဝင်လာချိန်" : "Imported"} {received} ICT</p>
      </div>
      <p className="mb-2 mt-3 text-xs text-ink/65">
        {my ? "အသုံးစရိတ်ထဲ ထည့်ပြီးပါပြီ။ အမျိုးအစား ရွေးပါ။" : "Already counted in spending. Tap a category to file it."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {(expanded ? categories : categories.slice(0, 4)).map(category => (
          <button key={category.id} type="button" disabled={!!savingTransactionId}
            onClick={() => void categorizeImport(tx, category.id)}
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-ink/10 px-3 text-sm font-medium transition hover:border-river/50 disabled:opacity-50">
            <CategoryIcon name={category.name} color={category.color} icon={category.icon} />
            <span className="truncate">{categoryLabel(category.name)}</span>
          </button>
        ))}
        {categories.length > 4 && <button type="button" onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded} className="min-h-11 px-2 text-sm font-semibold text-river">
          {expanded ? (my ? "လျှော့ပြရန်" : "Less") : (my ? "အားလုံး" : "All categories")}
        </button>}
        {!categories.length && <button type="button" className="min-h-11 text-sm text-river" onClick={() => chooseTab("settings")}>
          {my ? "အမျိုးအစား ထည့်ရန်" : "Add an expense category"}
        </button>}
        <button type="button" disabled={!!savingTransactionId} className="ml-auto min-h-11 px-2 text-xs font-medium text-ink/60 hover:text-coral"
          onClick={() => {
            if (window.confirm(my ? amount + " ကို ဖျက်မလား။" : "Delete this " + amount + " expense from your records?")) void deleteTransaction(tx.id);
          }}>
          {my ? "ဖျက်ရန်" : "Remove expense"}
        </button>
      </div>
    </section>
  );
}
