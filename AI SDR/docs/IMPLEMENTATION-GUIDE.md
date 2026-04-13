# Implementation guide — Apps Script, prompt, voice tool, sidebar

> **Sharing with a developer?** [`DEVELOPER-HANDOFF.md`](DEVELOPER-HANDOFF.md) is written as **add-ons to an existing build** and includes **full `Code.gs` + `Sidebar.html`** in the same file (no other attachment needed).

## What you need in production

| Piece | Required? | Purpose |
|-------|-----------|---------|
| **`Code.gs`** in the Sheet-bound project | Yes | OBD dialer + `doPost` webhook |
| **`Sidebar.html`** in the same Apps Script project | No | Internal QA only — buttons for 12 scenarios |
| **Web App deployment** | Yes | Voice bot POSTs here to update the sheet |
| **Script Properties** | Yes | Secrets + `WEB_APP_URL`; optional `TEST_PHONE`, `WEBHOOK_SECRET` |
| **Prompt update** | Recommended | Align tool name + JSON keys with [`prompts/VOICE-TOOL-SCHEMA.md`](../prompts/VOICE-TOOL-SCHEMA.md) and the “Sheet update tool” section in [`prompts/shikha-voice-agent.md`](../prompts/shikha-voice-agent.md) |
| **Extra “panel” / frontend** | No | MyOperator voice only needs the HTTP tool; the Sheet sidebar is for humans testing |

---

## Step 1 — Copy code into Apps Script

1. Open the spreadsheet → **Extensions → Apps Script**.
2. Delete default `Code.gs` content (or create a new project bound to this sheet).
3. Paste the full contents of repo file [`scripts/google-apps-script/Code.gs`](../scripts/google-apps-script/Code.gs).
4. **Add the sidebar file:** **+** → **HTML** → name it **`Sidebar`** (must match `createHtmlOutputFromFile('Sidebar')`).
5. Paste contents of [`scripts/google-apps-script/Sidebar.html`](../scripts/google-apps-script/Sidebar.html) into that HTML file.
6. **Save** (disk icon).

---

## Step 2 — Sheet layout

Tab name: **`AI SDR Leads Data`**.

| Col | Header (suggested) |
|-----|---------------------|
| A | Phone |
| B | Name |
| D | Status |
| E | Demo Booked |
| F | Follow Up Required |
| G | Handover To Agent |
| H | Handover Summary |
| I | Last Call Time |
| J | OBD Code |
| K | OBD Unique ID |
| L | Error |
| M | Planned time *(demo or callback — same column)* |
| N | Conversation insights *(bot / QA)* |
| O | Handoff / demo brief *(use case, volumes for AE)* |
| P | Notes *(misc)* |

Row 1 = headers, data from row 2. If you used an older sheet where **notes** lived in **N**, move that header to **P** and add **N** / **O** as above.

---

## Step 3 — Script Properties

**Project Settings** (gear) → **Script properties** → **Add row**:

| Property | When |
|----------|------|
| `COMPANY_ID`, `SECRET_TOKEN`, `PUBLIC_IVR_ID`, `OBD_API_KEY` | Required for **Initiate Calls → Start Calling** |
| `WEB_APP_URL` | After Web App deploy; required for sidebar simulations |
| `TEST_PHONE` | Digits only, must exist in column A; required for sidebar / menu simulations |
| `WEBHOOK_SECRET` | Optional; if set, append `&token=...` on every voice POST and on GET `?action=ping` |

---

## Step 4 — Deploy Web App

1. **Deploy → New deployment** → type **Web app**.
2. **Execute as:** Me.
3. **Who has access:**  
   - **Anyone** — simplest if MyOperator calls Google from the internet.  
   - Stricter options may block the voice backend unless it supports Google auth (rare).
4. Copy the **Web app URL** → Script Property **`WEB_APP_URL`**.
5. If you change script later, use **Deploy → Manage deployments → Edit (pencil) → New version** so the URL keeps working.

**Optional GET check**

```text
{WEB_APP_URL}?action=ping
```

If `WEBHOOK_SECRET` is set:

```text
{WEB_APP_URL}?action=ping&token=YOUR_SECRET
```

---

## Step 5 — Configure MyOperator (voice tool)

1. Create one tool/function, e.g. **`update_lead_data_sheet`**.
2. **Method:** POST.
3. **URL pattern:** `{WEB_APP_URL}?phone={{caller_or_lead_phone}}`  
   - Map `{{...}}` to whatever variable your IVR exposes (CLI / lead id).  
   - If using `WEBHOOK_SECRET`, add `&token=...` (static secret from Script Properties).
4. **Headers:** `Content-Type: application/json`.
5. **Body:** JSON built from conversation outcome — see [`prompts/VOICE-TOOL-SCHEMA.md`](../prompts/VOICE-TOOL-SCHEMA.md) and [`docs/SIMULATION.md`](SIMULATION.md).

---

## Step 6 — Update your Shikha prompt

1. Keep all conversational rules as they are.
2. Replace vague “call `update_lead_data_sheet(...)`” lines with: **your platform’s exact tool invocation** that performs the HTTP POST (some UIs want you to describe the tool once in a “tools” section instead of inline).
3. Ensure the model sends **`handover_to_agent`** (not only `hand_over_to_agent`) in JSON unless you rely on aliases.
4. When a demo time is agreed, optionally send **`demo_slot`** / **`scheduled_slot`** so column **M** fills automatically.

You do **not** need a separate “panel” on MyOperator if the tool above is wired correctly.

---

## Step 7 — Test without voice (Sheet UI)

1. Set `WEB_APP_URL` and `TEST_PHONE` (a real row in column A).
2. Refresh the Sheet → **AI SDR → Open control panel (sidebar)** → click scenarios **1–12**.
3. Or use **AI SDR → Run simulation** submenu.
4. **AI SDR → POST test: active row phone + scenario 1** — uses column **A** of the selected row (handy without `TEST_PHONE`).

---

## How to update later

| Change | What to do |
|--------|------------|
| New sheet columns | Edit `COL_` in `Code.gs` and add write logic in `applyLeadPatch_`. |
| New outcome / status | Add to `VALID_STATUSES_` only if you really need a new label; update prompt + SIMULATION.md. |
| New test scenario | Add entry to `SCENARIO_PAYLOADS_`, a `sim13` menu item, and a sidebar button. |
| Rotate secrets | New **deployment version** not always needed; update Script Properties + MyOperator tool URL/token. |
| Stricter auth | Keep using `WEBHOOK_SECRET`; do not rely on URL hiding alone. |

---

## Files in repo (reference)

| File | Role |
|------|------|
| [`scripts/google-apps-script/Code.gs`](../scripts/google-apps-script/Code.gs) | Paste into Apps Script |
| [`scripts/google-apps-script/Sidebar.html`](../scripts/google-apps-script/Sidebar.html) | Second file **Sidebar** in Apps Script |
| [`prompts/VOICE-TOOL-SCHEMA.md`](../prompts/VOICE-TOOL-SCHEMA.md) | Copy into voice tool config |
| [`docs/SIMULATION.md`](SIMULATION.md) | Expected JSON per scenario |
