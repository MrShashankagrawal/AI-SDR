# Voice platform — `update_lead_data_sheet` tool schema

Use this when configuring **function calling** / **tools** on MyOperator (or any HTTP tool). Point the tool at your **Apps Script Web App** deployment URL.

## Endpoint

```
POST {WEB_APP_URL}?phone={digits_or_+91digits}[&token={WEBHOOK_SECRET}]
```

- `phone` (required query): must match a row in sheet column **A** (normalised: `+91` stripped).
- `token` (optional query): required if Script Property `WEBHOOK_SECRET` is set.

## Request body (JSON)

All keys optional except you should always send enough fields to reflect the **final** call outcome.

| Property | Type | Allowed values / notes |
|----------|------|-------------------------|
| `status` | string | `Not Called`, `Called`, `Qualified`, `Not Interested`, `Callback Required` |
| `demo_booked` | string | `Yes`, `No` |
| `follow_up_required` | string | `Yes`, `No` |
| `handover_to_agent` | string | `Yes`, `No` |
| `handover_summary` | string | Short ops note (column **H**) — transfer / exit reason |
| `scheduled_time` | string | **Preferred:** one field for **when** (demo *or* callback), e.g. `2025-03-24 10:30 IST` or `Tomorrow 4pm` → column **M** |
| `planned_time` | string | Alias of `scheduled_time` |
| `demo_slot` | string | Alias of `scheduled_time` (demo) |
| `scheduled_slot` | string | Alias of `scheduled_time` |
| `callback_slot` / `callback_time` | string | Alias of `scheduled_time` (callback) |
| `conversation_insights` | string | How they spoke — tone, language mix, interruptions, confusion, objections → column **N** (bot improvement) |
| `call_quality_notes` | string | Alias of `conversation_insights` |
| `interaction_summary` | string | Alias of `conversation_insights` |
| `handoff_brief` | string | **Demo / AE prep:** use case, products, volumes, CRM, team size, budget → column **O** |
| `discovery_summary` | string | Alias of `handoff_brief` |
| `demo_prep_notes` | string | Alias of `handoff_brief` |
| `notes` | string | Misc (column **P**) |

Aliases: `follow_up` → `follow_up_required`; `hand_over_to_agent` → `handover_to_agent`.

**When to send `scheduled_time` (M):** If `demo_booked` is **Yes** or `status` is **Callback Required** and the customer gave *any* time preference — capture it before the final tool call.

## Example: happy path demo booked

```json
{
  "status": "Qualified",
  "demo_booked": "Yes",
  "follow_up_required": "No",
  "handover_to_agent": "No",
  "scheduled_time": "Mon 24 Mar 2025, 10:30 AM IST",
  "handover_summary": "Demo booked after qualification",
  "conversation_insights": "English throughout; clear answers; asked pricing early; no interruptions after min 2.",
  "handoff_brief": "WhatsApp + IVR; ~50 enquiries/day; manual today; no CRM named; budget ~5–6k/mo; SME owner.",
  "notes": "Prefers morning slots"
}
```

## Example: not interested

```json
{
  "status": "Not Interested",
  "demo_booked": "No",
  "follow_up_required": "No",
  "handover_to_agent": "No"
}
```

## Health check (GET)

If the Web App is deployed to allow GET:

```
GET {WEB_APP_URL}?action=ping[&token=...]
```

Returns JSON `{ "status": 200, "message": "AI SDR webhook OK", ... }`.

## Do you need more “panels”?

No extra **frontend** is required for production: the voice bot only needs this HTTP tool. The **Google Sheet sidebar** in this repo is for **internal QA** (running the 12 scenarios against `TEST_PHONE`).
