import { createHash } from "node:crypto";
import { createSupabaseServiceClient } from "@athonesayate/shared/supabase";
import { readShortcutAmount } from "@/lib/shortcut";

export const runtime = "nodejs";

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

// An amount-only alert has no bank transaction ID. Give rapid retries the
// same database ID within a short, fixed interval, including across servers.
function importId(token: string, amount: string, key: string) {
  if (key) return hash(token + ":" + key); // Preserve existing Shortcuts' IDs.
  const interval = Math.floor(Date.now() / 10_000);
  return hash(token + ":auto:" + interval + ":" + Number(amount).toFixed(2));
}

function reply(result: string, status = 200) {
  return Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const token = /^Bearer (ats_[a-f0-9]{64})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return reply("unauthorized", 401);
  const key = request.headers.get("idempotency-key") ?? "";
  if (key && !/^[0-9]{10,12}$/.test(key)) return reply("invalid request key", 400);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return reply("expected JSON", 415);
  }
  // Never log or echo input, including on a misconfigured phone.
  if (Number(request.headers.get("content-length")) > 128) return reply("invalid amount", 400);
  const body = await request.text();
  if (body.length > 128) return reply("invalid amount", 400);
  let amount;
  try {
    amount = readShortcutAmount(JSON.parse(body));
  } catch {
    return reply("invalid amount", 400);
  }
  if (!amount) return reply("invalid amount", 400);

  const db = createSupabaseServiceClient();
  if (!db) return reply("import server not configured", 503);
  const { data, error, status } = await db.rpc("import_shortcut_expense", {
    p_token_hash: hash(token),
    p_import_id: importId(token, amount, key),
    p_amount: amount
  });
  // Keep upstream details private. Distinguish a deployment issue from an
  // invalid phone key, so users don't revoke a working key during an outage.
  if (error) {
    if (status === 401 || status === 403) return reply("import server access denied", 503);
    return reply("import database unavailable", 503);
  }
  if (data === "saved" || data === "duplicate") return reply(data);
  if (data === "unauthorized") return reply(data, 401);
  return reply("invalid request", 400);
}
