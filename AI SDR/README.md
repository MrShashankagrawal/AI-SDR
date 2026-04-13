# AI SDR (MyOperator)

Outbound voice SDR (“Shikha”) backed by a **model prompt**, **MyOperator OBD API**, and a **Google Sheet** as the system of record.

## Folder layout

| Path | Purpose |
|------|--------|
| [`docs/`](docs/) | Planning, integration, simulation matrix, legacy inbound flow |
| [`prompts/`](prompts/) | Voice agent prompt (`shikha-voice-agent.md`) |
| [`knowledge-base/`](knowledge-base/) | Retrieval KB (`kb.txt`) + README |
| [`scripts/google-apps-script/`](scripts/google-apps-script/) | Apps Script to paste into the Sheet project |
| [`scripts/sync-kb-from-root.sh`](scripts/sync-kb-from-root.sh) | Optional: copy `kb.txt` from repo root into `knowledge-base/` after save |
| [`web/`](web/) | Static flow diagram HTML (Vercel) |
| [`reference/`](reference/) | Spreadsheets and other non-code reference files |

## Quick links

| Resource | Path |
|----------|------|
| Planning | [`docs/PLANNING.md`](docs/PLANNING.md) |
| Simulations | [`docs/SIMULATION.md`](docs/SIMULATION.md) |
| Sheet outcomes (easy read) | [`docs/SHEET-OUTCOMES-BY-CALL-FLOW.md`](docs/SHEET-OUTCOMES-BY-CALL-FLOW.md) |
| **Developer add-ons + code (one file)** | [`docs/DEVELOPER-HANDOFF.md`](docs/DEVELOPER-HANDOFF.md) |
| Webhook / columns | [`docs/INTEGRATION.md`](docs/INTEGRATION.md) |
| Apps Script setup | [`docs/APPS-SCRIPT.md`](docs/APPS-SCRIPT.md) |
| Full implementation steps | [`docs/IMPLEMENTATION-GUIDE.md`](docs/IMPLEMENTATION-GUIDE.md) |
| Voice tool JSON schema | [`prompts/VOICE-TOOL-SCHEMA.md`](prompts/VOICE-TOOL-SCHEMA.md) |
| Voice prompt | [`prompts/shikha-voice-agent.md`](prompts/shikha-voice-agent.md) |
| Apps Script + sidebar HTML | [`scripts/google-apps-script/`](scripts/google-apps-script/) |

## Quick start

1. Read [`docs/PLANNING.md`](docs/PLANNING.md).
2. Follow [`docs/IMPLEMENTATION-GUIDE.md`](docs/IMPLEMENTATION-GUIDE.md): paste [`scripts/google-apps-script/Code.gs`](scripts/google-apps-script/Code.gs) + [`Sidebar.html`](scripts/google-apps-script/Sidebar.html), deploy Web App, set **Script Properties** ([`docs/APPS-SCRIPT.md`](docs/APPS-SCRIPT.md)).
3. Keep the KB in [`knowledge-base/kb.txt`](knowledge-base/kb.txt). If you still have an unsaved or root-level `kb.txt`, save it and run `bash scripts/sync-kb-from-root.sh`.
4. Align your voice agent tool payloads with [`docs/SIMULATION.md`](docs/SIMULATION.md).

## Security

Do **not** commit live `secret_token`, `x-api-key`, or `company_id` values. The sample script reads them from **Script Properties**.
