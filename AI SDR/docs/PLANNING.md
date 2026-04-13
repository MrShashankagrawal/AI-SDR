# Planning — AI SDR Voice Agent & Sheet Integration

## What we are building

An **outbound** Indian-English / Hinglish SDR voice experience that:

1. Dials leads from **Google Sheets** via **MyOperator OBD API**.
2. Follows a **strict conversational policy** (language lock, no hallucinated pricing, qualification gates, demo rules).
3. Persists outcomes back to the same sheet through an **HTTP webhook** implemented as **Google Apps Script `doPost`**.

Secondary documentation in this repo includes an older **inbound** flow doc ([`docs/legacy/AI-SDR-Voice-Bot-Flow.md`](legacy/AI-SDR-Voice-Bot-Flow.md)) for team reference; the **live** outbound behavior is defined in [`prompts/shikha-voice-agent.md`](../prompts/shikha-voice-agent.md).

---

## System components

```mermaid
flowchart LR
  subgraph sheet [Google Sheet]
    Leads[AI SDR Leads Data]
  end
  subgraph gas [Apps Script]
    Menu[Start Calling]
    OBD[UrlFetch OBD API]
    WebApp[doPost Web App]
  end
  subgraph mo [MyOperator]
    OBDAPI[obd-api]
    IVR[IVR / Voice Bot]
  end
  Leads --> Menu
  Menu --> OBD
  OBD --> OBDAPI
  OBDAPI --> IVR
  IVR -->|tool: update_lead_data_sheet| WebApp
  WebApp --> Leads
```

| Layer | Responsibility |
|--------|----------------|
| **Sheet** | Source list (phone, name, status, demo, follow-up, handover, timestamps, OBD response codes). |
| **Apps Script — trigger** | Reads rows, formats `+91`, POSTs to OBD API, writes response to columns. |
| **MyOperator** | Places outbound call; hosts voice bot that follows the model prompt. |
| **Voice agent tools** | Must call the Web App URL with `phone` + JSON body matching `doPost` (see `INTEGRATION.md`). |
| **Apps Script — `doPost`** | Validates payload, finds row by phone, updates fields, stamps `last_call_time`. |

---

## Knowledge Base (KB) policy

The prompt requires **answers only from KB** (e.g. your **Central Repository** sheet: Process, Department Docs). Operationally:

- Maintain KB **outside** the voice model or via RAG / tool lookup your platform supports.
- **Pricing** in the prompt is already bounded (e.g. WhatsApp from ₹2500, IVR+WhatsApp from ₹5000); the bot must not invent new numbers.

---

## Qualification & sheet semantics

| Status | Meaning (suggested) |
|--------|---------------------|
| `Not Called` | Row never dialed or not yet updated after dial. |
| `Called` | Contacted; not qualified, or disqualified without hard rejection. |
| `Qualified` | Intent + budget rules met; good fit for MyOperator demo track. |
| `Not Interested` | Hard no, wrong number, or policy exit. |
| `Callback Required` | Needs human or future call; agent busy; soft deferral. |

`demo_booked`, `follow_up_required`, `handover_to_agent` are **Yes/No** flags aligned with the webhook.

---

## Simulation strategy (why 12 scenarios)

Your voice platform is non-deterministic; **automated conversation** tests often live in the vendor’s tools. This repo treats the **sheet webhook** as the contract:

- **Voice / LLM tests**: manual or platform-native (play transcripts, assert spoken behavior).
- **Data layer tests**: deterministic — POST the same JSON the bot’s function would send; assert row updates.

`docs/SIMULATION.md` maps each persona to **expected `doPost` body** so engineering can verify the integration even when TTS/ASR varies.

---

## Roadmap (suggested)

1. **Normalize tool payload** — voice agent sends `follow_up_required` (and optional `handover_summary`) consistently.
2. **Add column** `Handover Summary` (e.g. column **H**) if ops needs free text; webhook already supports it in sample `Code.gs`.
3. **Idempotency** — optional `call_id` column to avoid double-counting retries.
4. **Central KB** — export or link Process tab docs into whatever retrieval the bot uses.
5. **Observability** — log failed webhook responses to column L or a separate “Errors” sheet.

---

## Related files

- [`SIMULATION.md`](SIMULATION.md) — scenario matrix and JSON examples.
- [`INTEGRATION.md`](INTEGRATION.md) — column map and parameter aliases.
- [`APPS-SCRIPT.md`](APPS-SCRIPT.md) — deploy and properties.
