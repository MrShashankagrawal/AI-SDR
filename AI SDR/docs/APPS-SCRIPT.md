# Google Apps Script — setup

## 1. Bind script to the spreadsheet

**Extensions → Apps Script**.

1. Add **`Code.gs`** — paste from [`scripts/google-apps-script/Code.gs`](../scripts/google-apps-script/Code.gs).
2. Add **HTML** file named **`Sidebar`** — paste from [`scripts/google-apps-script/Sidebar.html`](../scripts/google-apps-script/Sidebar.html).  
   The name must be `Sidebar` (no spaces) so `createHtmlOutputFromFile('Sidebar')` works.

Full walkthrough: [`IMPLEMENTATION-GUIDE.md`](IMPLEMENTATION-GUIDE.md).

## 2. Script Properties (Project Settings → Script properties)

| Property | Example | Used by |
|----------|---------|---------|
| `COMPANY_ID` | *(from MyOperator)* | `triggerApiCalls` |
| `SECRET_TOKEN` | *(from MyOperator)* | `triggerApiCalls` |
| `PUBLIC_IVR_ID` | *(IVR / campaign id)* | `triggerApiCalls` |
| `OBD_API_KEY` | `x-api-key` header value | `triggerApiCalls` |
| `WEB_APP_URL` | `https://script.google.com/macros/s/.../exec` | Webhook + simulations + sidebar |
| `TEST_PHONE` | `9876543210` | Menu/sidebar simulations (must exist in col A) |
| `WEBHOOK_SECRET` | *(optional random string)* | If set, require `?token=` on POST/GET |

Never commit real values to git.

## 3. Deploy Web App (for `doPost` / `doGet`)

1. **Deploy → New deployment → Select type: Web app**  
2. Execute as: **Me**  
3. Who has access: **Anyone** (typical for server-side voice POST), unless you know your stack supports signed Google requests.  
4. Copy the **URL** into `WEB_APP_URL`.

**Health:** `GET {URL}?action=ping` (add `&token=...` if `WEBHOOK_SECRET` is set).

After code changes: **Manage deployments → Edit → New version**.

## 4. Authorize

First run of **Start Calling**, a simulation, or opening the sidebar may trigger OAuth prompts.

## 5. Sheet tab

Sheet **`AI SDR Leads Data`** with columns per [`INTEGRATION.md`](INTEGRATION.md) (include **H**; optional **M**, **N**).

## 6. Menus

Refresh the Sheet:

- **Initiate Calls → Start Calling** — OBD dial loop.  
- **AI SDR → Open control panel (sidebar)** — 12 scenario buttons.  
- **AI SDR → Run simulation** — same payloads via submenu.  
- **AI SDR → POST test: active row phone + scenario 1** — uses selected row’s column **A**.

## Troubleshooting

- **404 from webhook:** phone not found — check column A vs `?phone=`.  
- **401:** `WEBHOOK_SECRET` set but `token` missing/wrong on URL.  
- **400 Invalid status:** status must match allowed list exactly.  
- **Partial updates:** omit JSON keys you do not want to change; `last_call_time` still updates on success.  
- **Sidebar empty / error:** confirm HTML file is named **`Sidebar`** exactly.
