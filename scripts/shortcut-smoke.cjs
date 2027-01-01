/** Local-only tests for the Shortcuts patterns, import contract and review state. */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createHash } = require("node:crypto");
const ts = require("typescript");

// Stub Supabase at the module boundary. Never read .env or send a network request.
function load(path, dependencies = {}) {
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, name => {
    assert.ok(Object.hasOwn(dependencies, name), "Unexpected dependency " + name);
    return dependencies[name];
  });
  return exports;
}

const shortcut = load("apps/web/lib/shortcut.ts");
const card = new RegExp(shortcut.cardPattern);
const mobile = new RegExp(shortcut.mobilePattern);
const cardText = "12/01 08:45 You used Be1st No. x'0000 at TEST*SHOP Amt 248.00 bt";
const mobileText = "Withdrawal/transfer/payment from your account x0000 of Bt 2000 via MOBILE; the available balance is Bt 98765.43";

function extract(pattern, text) {
  const match = pattern.exec(text);
  return match?.[1].replaceAll(",", "");
}

assert.equal(extract(card, cardText), "248.00");
assert.equal(extract(card, shortcut.cardExample), "248.00");
assert.equal(extract(mobile, shortcut.mobileExample), "2000");
assert.equal(mobile.exec(shortcut.mobileExample).length, 2);
assert.ok(!mobile.exec(shortcut.mobileExample)[0].includes("98765"));
assert.equal(extract(card, cardText.replace("TEST*SHOP", "OTP 123456")), undefined);
assert.equal(extract(card, cardText.replace("TEST*SHOP", "SHOP Amt 99.00 bt")), undefined);
assert.equal(extract(card, cardText.replace("0000", "000000")), undefined);
assert.equal(extract(mobile, mobileText + " OTP 123456"), undefined);
assert.equal(extract(mobile, mobileText + "\n" + mobileText), undefined);
assert.equal(extract(mobile, mobileText.replace("98765.43", "unknown")), undefined);
assert.equal(extract(card, cardText.replace("248.00", "11,123.40")), "11123.40");
assert.equal(extract(mobile, mobileText), "2000");
assert.equal(extract(mobile, mobileText.replace("2000", "2,000.25")), "2000.25");
assert.equal(extract(mobile, mobileText.replace("2000", "")), undefined);
assert.equal(extract(mobile, mobileText.replace("2000", "2,00")), undefined);
for (const text of ["OTP 111111", "Balance is Bt 1000", "Deposit of Bt 4000", "OTP " + cardText]) {
  assert.equal(extract(card, text), undefined);
  assert.equal(extract(mobile, text), undefined);
}
assert.equal(extract(card, mobileText), undefined);
assert.equal(extract(mobile, cardText), undefined);

const calls = [];
let outcome = "saved";
const { POST } = load("apps/web/app/api/shortcuts/expense/route.ts", {
  "node:crypto": require("node:crypto"),
  "@/lib/shortcut": shortcut,
  "@athonesayate/shared/supabase": {
    createSupabaseServiceClient: () => outcome === "unconfigured" ? null : ({
      rpc: async (name, args) => {
        assert.equal(name, "import_shortcut_expense");
        calls.push(args);
        return {
          data: outcome,
          error: outcome === "failed" || outcome === "denied" ? { message: "private details" } : null,
          status: outcome === "denied" ? 403 : outcome === "failed" ? 500 : 200
        };
      }
    })
  }
});
const token = "ats_" + "f".repeat(64);
function send(payload, headers = {}) {
  return POST(new Request("https://example.invalid/api/shortcuts/expense", {
    method: "POST",
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json",
      ...headers
    },
    body: JSON.stringify(payload)
  }));
}

async function run() {
  for (const amount of [null, true, {}, [], -1, "0.00", "1.234", "2,000", "1e3", 10000000000, mobileText]) {
    assert.equal((await send({ amount })).status, 400);
  }
  for (const field of ["balance", "message", "notes", "account_id", "category_id", "user_id"]) {
    assert.equal((await send({ amount: "2000", [field]: "123" })).status, 400);
  }
  assert.equal((await send({ amount: 42 }, { authorization: "" })).status, 401);
  assert.equal((await send({ amount: 42 }, { "idempotency-key": "invalid" })).status, 400);
  assert.equal((await send({ amount: 42 }, { "content-type": "text/plain" })).status, 415);
  assert.equal(calls.length, 0);
  const originalNow = Date.now;
  try {
    let now = 100_000;
    Date.now = () => now;
    const first = await send({ amount: extract(mobile, mobileText) });
    assert.deepEqual(await first.json(), { result: "saved" });
    const initialId = calls[0].p_import_id;
    assert.match(initialId, /^[a-f0-9]{64}$/);
    assert.equal(calls[0].p_amount, "2000");
    now += 9_999;
    await send({ amount: "2000.00" }, { "idempotency-key": "" });
    assert.equal(calls.at(-1).p_import_id, initialId);
    await send({ amount: 2000.01 });
    assert.notEqual(calls.at(-1).p_import_id, initialId);
    await send({ amount: 2000 }, { authorization: "Bearer ats_" + "e".repeat(64) });
    assert.notEqual(calls.at(-1).p_import_id, initialId);
    now += 1;
    await send({ amount: 2000 });
    assert.notEqual(calls.at(-1).p_import_id, initialId);
  } finally {
    Date.now = originalNow;
  }
  assert.equal((await send({ amount: 42 }, { "idempotency-key": "1234567890" })).status, 200);
  calls.length = 0;
  const legacy = { "idempotency-key": "123456789123" };
  assert.equal((await send({ amount: "2000" }, legacy)).status, 200);
  assert.deepEqual(calls[0], {
    p_token_hash: createHash("sha256").update(token).digest("hex"),
    p_import_id: createHash("sha256").update(token + ":123456789123").digest("hex"),
    p_amount: "2000"
  });
  outcome = "duplicate";
  assert.deepEqual(await (await send({ amount: 2000 }, legacy)).json(), { result: "duplicate" });
  assert.deepEqual(calls[0], calls[1]);
  outcome = "unauthorized";
  assert.equal((await send({ amount: 2000 })).status, 401);
  for (const [state, result] of [
    ["unconfigured", "import server not configured"],
    ["denied", "import server access denied"],
    ["failed", "import database unavailable"]
  ]) {
    outcome = state;
    const response = await send({ amount: 2000 });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { result });
  }

  const { mergeNewImports } = load("apps/web/lib/offline-data.ts", {
    "@athonesayate/shared/supabase-data": {}, "./demo-data": {}
  });
  const edited = { id: "a", categoryId: "food" };
  const incoming = { id: "b" };
  assert.deepEqual(mergeNewImports([edited], [{ id: "a" }, incoming]), [incoming, edited]);

  // Quick pick and Undo write both fields together and preserve unrelated edits.
  const row = {
    id: "b", amount: 248, type: "expense", shortcut_import_id: "sample", notes: "",
    created_at: "2026-12-18T08:17:00Z", category_id: null, subcategory_id: null
  };
  const remote = load("packages/shared/src/supabase-data.ts", {
    "./pagination": {},
    "./supabase": { getSupabaseClient: () => ({
      from(table) {
        assert.equal(table, "transactions");
        let matches = true;
        let patch;
        return {
          update(values) {
            assert.deepEqual(Object.keys(values), ["category_id", "subcategory_id", ...("notes" in values ? ["notes"] : [])]);
            patch = values;
            return this;
          },
          eq(key, value) { matches &&= row[key] === value; return this; },
          is(key, value) { return this.eq(key, value); },
          not(key, op, value) { assert.equal(op, "is"); matches &&= row[key] !== value; return this; },
          select() { return this; },
          maybeSingle() { return { data: matches ? Object.assign(row, patch) : null }; }
        };
      }
    }) }
  });
  const review = load("apps/web/lib/offline-data.ts", {
    "@athonesayate/shared/supabase-data": remote, "./demo-data": {}
  });
  row.notes = "Edited elsewhere";
  await assert.rejects(review.setImportCategory(incoming, "food", "lunch", "Lunch"), /expense has changed/);
  row.notes = "";
  const picked = await review.setImportCategory(incoming, "food", "lunch", "Lunch");
  assert.equal(picked.notes, "Lunch");
  assert.equal(picked.categoryId, "food");
  assert.equal(picked.subcategoryId, "lunch");
  row.subcategory_id = "coffee";
  await assert.rejects(review.setImportCategory(picked, null), /expense has changed/);
  assert.equal(row.subcategory_id, "coffee");
  row.subcategory_id = "lunch";
  const undone = await review.setImportCategory(picked, null);
  assert.equal(undone.notes, "Lunch");
  assert.equal(row.category_id, null);
  assert.equal(row.subcategory_id, null);
  assert.equal(undone.categoryId, undefined);
  assert.equal(undone.subcategoryId, undefined);
  assert.equal(undone.shortcutReceivedAt, row.created_at);
  assert.equal(undone.amount, 248);
  const categoryOnly = await review.setImportCategory(undone, "food");
  assert.equal(row.subcategory_id, null);
  row.category_id = "transport";
  await assert.rejects(review.setImportCategory(categoryOnly, null), /expense has changed/);
  assert.equal(row.category_id, "transport");

  // Exercise the optimistic result and the serialized queue without a real browser.
  row.category_id = null;
  const storage = new Map();
  global.window = {};
  global.localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
  Object.defineProperty(global, "navigator", { configurable: true, value: { onLine: false } });
  const offline = load("apps/web/lib/offline-data.ts", {
    "@athonesayate/shared/supabase-data": {
      setImportCategory(...args) {
        if (!navigator.onLine) throw new Error("Failed to fetch");
        return remote.setImportCategory(...args);
      }
    }, "./demo-data": {}
  });
  offline.setActiveUser("sample");
  const queued = await offline.setImportCategory(undone, "food", "lunch", "Team lunch");
  assert.equal(queued.notes, "Team lunch");
  assert.equal(queued.subcategoryId, "lunch");
  assert.equal(row.category_id, null);
  navigator.onLine = true;
  await offline.replayQueue();
  assert.equal(row.category_id, "food");
  assert.equal(row.notes, "Team lunch");
  assert.equal(row.subcategory_id, "lunch");
  navigator.onLine = false;
  const queuedUndo = await offline.setImportCategory(queued, null);
  assert.equal(queuedUndo.subcategoryId, undefined);
  navigator.onLine = true;
  await offline.replayQueue();
  assert.equal(row.category_id, null);
  assert.equal(row.subcategory_id, null);
  assert.equal(row.notes, "Team lunch");
  console.log("Shortcut checks passed.");
}

run().catch(error => { console.error(error); process.exitCode = 1; });
