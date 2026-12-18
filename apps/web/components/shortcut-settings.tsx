"use client";

import { useEffect, useState } from "react";
import { Copy, Smartphone } from "lucide-react";
import { getSupabaseClient } from "@athonesayate/shared/supabase";
import { cardExample, cardPattern, mobileExample, mobilePattern } from "@/lib/shortcut";
import { useApp } from "./app-context";

const control = "min-h-11 rounded-lg border border-ink/10 px-3 text-sm font-medium hover:bg-ink/5 disabled:opacity-50";

function CopyValue({ label, value, secret = false }: { label: string; value: string; secret?: boolean }) {
  const [status, setStatus] = useState("");
  return (
    <div className="my-2 min-w-0">
      <button type="button" className={control + " inline-flex items-center gap-2 text-river"}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setStatus("Copied");
          } catch {
            setStatus("Select and copy the text below");
          }
        }}>
        <Copy size={15} /> Copy {label}
      </button>
      <span role="status" className="ml-2 text-xs">{status}</span>
      {(!secret || status.startsWith("Select")) && (
        <code className="mt-1 block select-all break-all rounded-lg bg-ink/5 p-2 text-xs">{value}</code>
      )}
    </div>
  );
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

function Setup({ accountId }: { accountId: string }) {
  const [connected, setConnected] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [mobile, setMobile] = useState(false);
  const db = getSupabaseClient();
  useEffect(() => {
    let active = true;
    if (!db) return;
    db.from("shortcut_connections").select("account_id").eq("account_id", accountId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError("Could not check this connection. Check your network and that migration 009 is installed.");
        else setConnected(!!data);
      });
    return () => { active = false; };
  }, [accountId, db]);

  async function toggle() {
    if (!db || busy || connected === null) return;
    if (connected && !window.confirm("Revoke access for this account? Existing expenses will stay in your records.")) return;
    setBusy(true);
    setError("");
    try {
      if (connected) {
        const { error } = await db.from("shortcut_connections").delete().eq("account_id", accountId).select("account_id").single();
        if (error) throw error;
        setToken("");
        setConnected(false);
      } else {
        const secret = "ats_" + hex(crypto.getRandomValues(new Uint8Array(32)));
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
        const { error } = await db.from("shortcut_connections").insert({
          account_id: accountId, token_hash: hex(new Uint8Array(digest))
        });
        if (error) throw error;
        setToken(secret);
        setConnected(true);
      }
    } catch {
      setError("Could not change access. Reopen setup to check the connection before trying again.");
    } finally {
      setBusy(false);
    }
  }

  if (!db || location.protocol !== "https:") return <p>Open the HTTPS version of Athonesayate to connect your phone.</p>;
  return (
    <div className="grid min-w-0 gap-3 text-sm">
      {error && <p role="alert" className="text-coral">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={connected === null || busy} onClick={toggle}
          className={connected ? control : "min-h-11 rounded-lg bg-river px-4 font-semibold text-bright disabled:opacity-50"}>
          {busy ? "Working…" : connected ? "Revoke access" : "Create import key"}
        </button>
        {connected && <span className="text-moss">Import key active</span>}
      </div>
      {token ? (
        <div className="rounded-xl bg-river/5 p-3">
          Copy this private header into Shortcuts before leaving setup. Anyone with it can add expenses to this account.
          <CopyValue label="Authorization value" value={"Bearer " + token} secret />
          <button type="button" className="min-h-10 font-semibold text-river" onClick={() => setToken("")}>Done with key</button>
        </div>
      ) : connected && <p>Lost the key? Revoke access and create a new one.</p>}
      <label className="grid min-w-0 gap-1 font-medium">Bank message
        <select className={control + " min-w-0 w-full bg-white"} value={mobile ? "mobile" : "card"} onChange={e => setMobile(e.target.value === "mobile")}>
          <option value="card">Be1st card purchase</option>
          <option value="mobile">Mobile payment or transfer</option>
        </select>
      </label>
      {mobile && <p className="rounded-lg bg-amber/10 p-3">This alert can also mean a withdrawal or transfer. Approve only actual purchases. Every import counts as spending.</p>}
      <ol className="grid min-w-0 list-decimal gap-3 pl-5 leading-relaxed text-ink/75">
        <li>In Shortcuts, create a Message automation. Set <strong>Sender</strong> to your bank and <strong>Message Contains</strong> to <strong>{mobile ? "Withdrawal/transfer/payment" : "You used Be1st"}</strong>. If you cannot select your bank, leave automatic imports off. The server cannot verify the sender.</li>
        <li>Use <strong>Match Text</strong> on the incoming message Content with this pattern. Add <strong>Count</strong> for Matches. If the count is not 1, use <strong>Stop This Shortcut</strong>.
          <CopyValue key={String(mobile)} label="pattern" value={mobile ? mobilePattern : cardPattern} />
        </li>
        <li>Use <strong>Get Group from Matched Text</strong> with group 1 of Matches. Use <strong>Replace Text</strong> to remove commas from the group. Name the result <strong>Amount</strong>.</li>
        <li>Before adding the network action, try this sample in a Text action as the input to Match Text. Use <strong>Show Result</strong> on Amount. It should show only <strong>{mobile ? "2000" : "248.00"}</strong>.
          <CopyValue key={String(mobile)} label="test message" value={mobile ? mobileExample : cardExample} />
          Switch back to message Content and remove Show Result. For multiple accounts, replace <code>{"[0-9]{4}"}</code> after x in Shortcuts with the expected four digits for this account.
        </li>
        <li>Right after setting Amount, add <strong>Get Contents of URL</strong> with method POST.
          <CopyValue label="URL" value={location.origin + "/api/shortcuts/expense"} />
          Add one header, <strong>Authorization</strong>, and paste the copied Bearer value. Set Request Body to JSON. Add one Text field named <strong>amount</strong> and select the Amount variable.
        </li>
        <li>Choose <strong>{mobile ? "Run After Confirmation" : "Run Immediately"}</strong> once the sender filter and amount are correct.</li>
      </ol>
      <p className="text-xs text-ink/65">Never send the message or the full match. Imports use Bangkok time and appear on the dashboard when you reopen the app.</p>
      <p className="text-xs text-ink/65">Equal amounts from the same import key count once per 10-second interval. Check Activity before retrying a payment or if you made two identical purchases close together.</p>
    </div>
  );
}

export function ShortcutSettings() {
  const { accounts, demoMode } = useApp();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const accountId = accounts.find(account => account.id === selected)?.id ?? accounts[0]?.id;
  if (demoMode) return null;
  return (
    <div className="min-w-0 rounded-lg border border-ink/10 bg-white p-3">
      <button type="button" className="flex min-h-11 w-full items-center gap-3 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-river/10 text-river"><Smartphone size={19} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">iOS Shortcuts</span>
          <span className="block text-xs text-ink/60">Import only the amount spent. Your message and balance stay on your iPhone.</span>
        </span>
        <span className="text-sm font-semibold text-river">{open ? "Close" : "Set up"}</span>
      </button>
      {open && (accountId ? <div className="mt-4 grid min-w-0 gap-3">
        <label className="grid gap-1 text-sm font-medium">Record expenses in
          <select value={accountId} onChange={e => setSelected(e.target.value)} className={control + " min-w-0 w-full bg-white"}>
            {accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
        </label>
        <Setup key={accountId} accountId={accountId} />
      </div> : <p>Add an account first.</p>)}
    </div>
  );
}
