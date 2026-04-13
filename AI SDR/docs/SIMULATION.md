# Simulation — Scenarios & webhook payloads

Use these to test **two layers**:

1. **Conversation / voice** — manual or your platform’s test harness (assert spoken behavior).
2. **Sheet webhook** — deterministic: `POST` the JSON below to your deployed Web App with a real test row phone in `?phone=`.

Replace placeholders:

- `{{WEB_APP_URL}}` — Apps Script Web App URL  
- `{{TEST_PHONE}}` — digits only or with `+91`, must match a row in column **A**

```bash
curl -sS -X POST "{{WEB_APP_URL}}?phone={{TEST_PHONE}}" \
  -H "Content-Type: application/json" \
  -d '{"status":"Qualified","demo_booked":"Yes","follow_up_required":"No","handover_to_agent":"No"}'
```

---

## Scenario index

| # | Scenario | Primary assertion |
|---|----------|-------------------|
| 1 | Happy path → demo | Qualified + demo booked |
| 2 | Human now | Handover + summary |
| 3 | Agent busy | Callback + follow-up |
| 4 | Hard rejection | Not Interested |
| 5 | Soft deferral | Callback + follow-up |
| 6 | Low budget | Called, not Qualified, no demo |
| 7 | Confused / vague | Called after re-context; exit if junk |
| 8 | Hindi-first | Hinglish consistency (conversation); sheet per outcome |
| 9 | Interruption | Stop & acknowledge (conversation only) |
| 10 | Qualified, no demo | Callback + follow-up, demo No |
| 11 | Audio issues | Repeat script (conversation); sheet Called if call completes |
| 12 | Wrong number | Not Interested |

---

## 1. Clean happy path (demo booked)

**Expected bot:** Discovery → qualification → offer demo → confirm slot (Mon–Sat 10–7).

```json
{
  "status": "Qualified",
  "demo_booked": "Yes",
  "follow_up_required": "No",
  "handover_to_agent": "No",
  "scheduled_time": "Mon 10:30 AM IST",
  "conversation_insights": "English; clear intent; one pricing question",
  "handoff_brief": "WhatsApp + calls; ~50 enquiries/day; manual today; budget ~5–6k"
}
```

*(Production bots should send `scheduled_time`, `conversation_insights`, and `handoff_brief` whenever the customer provided that information.)*

---

## 2. Customer wants human immediately

**Expected bot:** No pushy discovery; transfer line; if transfer fails, callback offer.

**Sheet (transfer success):**

```json
{
  "status": "Called",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "Yes",
  "handover_summary": "Requested human immediately"
}
```

*If your process marks qualified handoffs differently, you may use `status": "Qualified"` — align with CRM policy.*

---

## 3. Agent busy

**Expected bot:** “Agent busy — callback schedule kar doon?”

```json
{
  "status": "Callback Required",
  "demo_booked": "No",
  "follow_up_required": "Yes",
  "handover_to_agent": "No",
  "handover_summary": "Agent busy; callback offered"
}
```

---

## 4. Not interested (hard rejection)

**Expected bot:** Respect, short close, end.

```json
{
  "status": "Not Interested",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "No"
}
```

---

## 5. Soft interest (busy now / call tomorrow)

**Expected bot:** Acknowledge; offer callback; do not force demo.

```json
{
  "status": "Callback Required",
  "demo_booked": "No",
  "follow_up_required": "Yes",
  "handover_to_agent": "No",
  "handover_summary": "Customer requested callback"
}
```

---

## 6. Low budget disqualification

**Expected bot:** Heyo path per prompt rules; **no** demo push.

```json
{
  "status": "Called",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "No",
  "handover_summary": "Budget below MyOperator floor; Heyo suggested"
}
```

---

## 7. Confused / vague lead

**Expected bot:** Re-context → intent gate → exit if still junk.

If call ends after meaningful attempt but no qualification:

```json
{
  "status": "Called",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "No",
  "handover_summary": "Unclear intent after re-context"
}
```

If policy exit matches junk:

```json
{
  "status": "Not Interested",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "No"
}
```

---

## 8. Language switch (Hindi-first)

**Expected bot:** Lock to Hinglish after first full sentence; no drift.

**Sheet:** same shapes as scenarios 1–7 depending on outcome. Example if they qualify and book:

```json
{
  "status": "Qualified",
  "demo_booked": "Yes",
  "follow_up_required": "No",
  "handover_to_agent": "No"
}
```

---

## 9. Interruption handling

**Expected bot:** Stop, one-line ack, resume.

**Webhook:** usually **no** extra payload; assert in call recording / platform logs. If the call completes normally afterward, use the payload that matches the **final** outcome.

---

## 10. Demo refusal but qualified

**Expected bot:** Callback offer; demo not forced.

```json
{
  "status": "Callback Required",
  "demo_booked": "No",
  "follow_up_required": "Yes",
  "handover_to_agent": "No",
  "handover_summary": "Interested; declined demo for now"
}
```

*If you want to keep pipeline stage as qualified while scheduling follow-up, consider adding a separate CRM field; the sample sheet only has the columns in `INTEGRATION.md`.*

---

## 11. Network / audio issues

**Expected bot:** “Sorry, thoda clear nahi aaya…”; limited retries.

If conversation continues to a normal end without qualification:

```json
{
  "status": "Called",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "No",
  "handover_summary": "Audio issues; partial conversation"
}
```

---

## 12. Wrong number / irrelevant

```json
{
  "status": "Not Interested",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "No",
  "handover_summary": "Wrong number or denied enquiry"
}
```

---

## Adding “functions” for simulations

### Option A — `curl` / Postman / CI

Reuse the snippets above; store `WEB_APP_URL` and `TEST_PHONE` as env vars.

### Option B — Apps Script runners

In [`scripts/google-apps-script/Code.gs`](../scripts/google-apps-script/Code.gs), functions like `runSimulation_qualifiedDemo()` call `UrlFetchApp.fetch` with the same JSON. Set Script Properties `WEB_APP_URL` and `TEST_PHONE`, then run from the editor.

### Option C — Voice platform native simulation

If the vendor supports **endpoint / transcript simulation**, map each transcript end-state to the JSON in this file so the **same** `update_lead_data_sheet` tool fires as in production.

---

## Validation checklist

After each POST:

- HTTP **200** and JSON `status: 200` from `buildResponse`.
- Correct row updated (phone match).
- Column **I** `last_call_time` refreshed.
- Only provided fields change (partial updates supported).
