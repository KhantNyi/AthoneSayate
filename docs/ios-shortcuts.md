# Import expenses from iPhone bank alerts

Athonesayate accepts a single THB amount. Apple Shortcuts reads the message on your iPhone. The app records the expense against the account you select and dates it when it arrives, in Bangkok time. The dashboard shows the import time to help you remember the purchase.

## Enable the integration

For an existing project with migrations through 008, apply [009_shortcut_imports.sql](../supabase/009_shortcut_imports.sql) once in Supabase. Deploy the web app over HTTPS with `SUPABASE_SERVICE_ROLE_KEY` set on the server. Never put that key in Shortcuts.

1. Sign in and open **Settings → iOS Shortcuts**. Choose the account that should receive expenses and create an import key. Keep setup open until you have pasted the Authorization value into your automation.
2. Choose a message format. Use one automation for each format. The selector changes the instructions and pattern. It does not control which messages your iPhone processes.
3. On your iPhone open **Shortcuts → Automation → + → Message**. Restrict it to the bank sender and the matching text below. If your sender cannot be selected, verify the sender locally before running any network action. Avoid enabling unattended imports without a sender check.

| Format | Message Contains | Suggested behavior |
| --- | --- | --- |
| Be1st purchase | `You used Be1st` | Run Immediately |
| Mobile banking | `Withdrawal/transfer/payment` | Run After Confirmation |

The mobile alert covers purchases, transfers and withdrawals. Approve only purchases. If you enable automatic import for this format, remove any transfers or withdrawals from the dashboard to correct spending totals. Avoid enabling overlapping automations for the same debit.

## Build the automation

Use the copy buttons in Settings for the exact pattern, destination URL and private Authorization value.

1. Add **Match Text**. Paste the pattern and select the incoming message's **Content** as input. After testing with the sample below, replace the `[0-9]{4}` matching the masked account suffix with the expected digits locally if multiple accounts get the same kind of alert. Keep those digits out of headers and the request body.
2. **Count** the items in Matches. Add **If** the count is not 1 → **Stop This Shortcut** → **End If**.
3. **Get Group from Matched Text** → group **1** of the original Matches variable. Do not select the Count result or the entire match.
4. **Replace Text** → replace commas with nothing in group 1. Set a variable named **Amount** to the result. Test this step before adding a network action.
5. Right after setting Amount, add **Get Contents of URL**. Paste the HTTPS URL from Settings ending in `/api/shortcuts/expense`. Select **POST** and **JSON**. Configure only the following entries.

| Location | Name | Value |
| --- | --- | --- |
| Header | `Authorization` | Paste the copied value, including the single `Bearer ` prefix |
| JSON body, Text | `amount` | Amount variable |

Already using the previous setup? You can keep a working Shortcut or delete the `Idempotency-Key` header and the actions that build RequestKey. Keep the comma removal for Amount and the stop inside the match-count check. Remove any temporary debugging stops after Amount.

Never select Shortcut Input or the full match as a request value. Never share the configured shortcut or screenshots of its headers. Anyone with the key can add expenses to the linked account. Revoke it in Settings if you lose it or change phones. Revocation leaves existing expenses intact.

## Test privately

Before connecting the network step, use a **Text** action with a fictional message in place of the incoming message and **Show Result** for Amount. Verify these outputs.

| Example | Expected result |
| --- | --- |
| `12/01 08:45 You used Be1st No. x'0000 at TEST SHOP Amt 248.00 bt` | `248.00` |
| `Withdrawal/transfer/payment from your account x0000 of Bt 2,000 via MOBILE; the available balance is Bt 98765.43` | `2000` |
| `The available balance is Bt 98765.43` | Stop |
| `OTP 111111` | Stop |

Run once with the network step enabled while the phone is unlocked and approve any iOS permission prompts. Check the result and remove the test expense. Switch the input back to message Content and remove any test displays before activating the automation.

## Review and recovery

- **Home** shows one uncategorized import at a time. Tap a category or open **More**. If the category has subcategories, pick one or tap **No subcategory** to save. Tap the back arrow to change categories. Categories without subcategories save immediately.
- Enter an optional note before choosing a category. **Skip** keeps the draft on that payment while the inbox stays open. **Undo** clears both selections and keeps the saved note. Use **Activity → Uncategorized** to see all pending imports together.
- Each import counts toward total spending immediately. Assigning a category updates that same transaction and the relevant category budget.
- The server returns `saved` or `duplicate`. By default, equal amounts with the same import credential in one fixed 10-second interval share an import ID. Two distinct purchases can be grouped together in that interval. A retry across an interval boundary can create another expense. Check Activity before retrying and add any missing purchase manually. Older Shortcuts that send a request key still use that key for duplicate detection.
- Shortcuts needs network access. The PWA's offline queue covers edits within the app. It cannot retry an external automation. Check Activity before resending a failed payment, especially around midnight.
- If the server returns 503, keep your phone key. For `import server not configured`, check the production Supabase URL and server-only service key. For `import server access denied`, check that the service key belongs to the same project and has server privileges. Redeploy after changing the settings. For `import database unavailable`, check database availability and migration 009.
- The app accepts only a positive amount with at most two decimal places. It cannot tell whether a valid number came from the right part of the text. Stop using the automation and retest locally if the bank changes its format.

Run `node scripts/shortcut-smoke.cjs` from the repo root to test the sample patterns and import contract without real account data.
