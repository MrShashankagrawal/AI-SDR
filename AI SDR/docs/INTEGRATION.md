# Integration — Webhook, columns, and naming

## Web App endpoint

Deploy the script as **Web app**:

- Execute as: **Me**
- Who has access: **Anyone** (or restrict if your voice stack supports auth headers — Apps Script is limited; often URL secrecy + IP allowlisting is used).

The voice platform (or simulation `curl`) calls:

```http
POST {WEB_APP_URL}?phone=9876543210[&token=YOUR_WEBHOOK_SECRET]
Content-Type: application/json

{ "status": "Qualified", "demo_booked": "Yes", ... }
```

Phone may include or omit `+91`; the script normalizes when matching column **A**.

If Script Property **`WEBHOOK_SECRET`** is set, every POST (and GET ping) must include matching query param **`token`**.

---

## Sheet: `AI SDR Leads Data`

| Column | Field | Notes |
|--------|--------|--------|
| A | Phone | Digits; script matches after stripping `+91`. |
| B | `custom_customer_name` | Used when dialing (from your `triggerApiCalls`). |
| D | `status` | `Not Called`, `Called`, `Qualified`, `Not Interested`, `Callback Required`. |
| E | `demo_booked` | `Yes` / `No`. |
| F | `follow_up_required` | `Yes` / `No`. |
| G | `handover_to_agent` | `Yes` / `No`. |
| H | `handover_summary` | Optional free text (add column if you use it). |
| I | `last_call_time` | Set on any successful webhook update. |
| J, K | OBD response | Written by `triggerApiCalls`. |
| L | Error message | Optional; your menu code may write here. |
| M | **Planned time** | **Demo or callback** — agreed date & time (see `scheduled_time` below). |
| N | **Conversation insights** | How they spoke: language, pace, confusion, objections — for **bot / QA improvement**. |
| O | **Handoff / demo brief** | Use case, channels, rough volumes, CRM, team size, budget band — for **AE before demo**. |
| P | `notes` | Short misc only if needed. |

**JSON → column mapping**

| JSON key(s) | Column |
|-------------|--------|
| `scheduled_time`, `planned_time`, `demo_slot`, `scheduled_slot`, `callback_slot`, `callback_time` | **M** |
| `conversation_insights`, `call_quality_notes`, `interaction_summary` | **N** |
| `handoff_brief`, `discovery_summary`, `demo_prep_notes` | **O** |
| `notes` | **P** |

Add headers for **M–P** if you use these fields. If `demo_booked` is **Yes** or `status` is **Callback Required**, the bot should send **M** whenever the customer gives a time.

Adjust column letters in `Code.gs` if your sheet differs.

---

## Prompt vs code — field aliases

Your prompt references:

- `update_lead_data_sheet(phone=..., status="...", demo_booked="...", follow_up_required="...", hand_over_to_agent="No")`

The sample `doPost` implementation accepts **aliases** so tools do not break:

| Prompt / tool name | JSON key accepted |
|--------------------|-------------------|
| `follow_up_required` | `follow_up_required` **or** `follow_up` |
| `hand_over_to_agent` | `handover_to_agent` **or** `hand_over_to_agent` |

Recommended: standardize on **`follow_up_required`** and **`handover_to_agent`** in the voice tool schema.

---

## Optional: `handover_summary`

For scenarios like *“Requested human immediately”*, send:

```json
{
  "status": "Called",
  "handover_to_agent": "Yes",
  "handover_summary": "Requested human immediately"
}
```

Ensure column **H** exists and is named consistently for your team.

---

## OBD outbound payload (reference)

Stored in **Script Properties**, not in source control:

- `COMPANY_ID`, `SECRET_TOKEN`, `PUBLIC_IVR_ID`, `OBD_API_KEY`

The dialer POSTs to `https://obd-api.myoperator.co/obd-api-v1` with body fields `company_id`, `secret_token`, `type`, `number`, `public_ivr_id`, `custom_customer_name`.

See [`APPS-SCRIPT.md`](APPS-SCRIPT.md) for property names used in `Code.gs`.
