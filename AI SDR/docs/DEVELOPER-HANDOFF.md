# AI SDR — add-ons for the current build (share this file only)

**Audience:** Dev already working on this project.  
**Intent:** What to **add or change** next — not a full product brief.  
**Code:** `Code.gs` + `Sidebar.html` are **copied at the end** so you can share **only this document**.

---

## 1. Delta vs what you likely have already

| Area | If you already have… | **Add / change** |
|------|----------------------|------------------|
| Sheet | A, B, D–L | Add **M, N, O, P** (headers below). If “Notes” lived in **N**, move misc notes to **P** and use **N/O** for new fields. |
| Webhook `doPost` | Status, demo, follow-up, handover, `handover_summary` | Map **`scheduled_time`** (and aliases) → **M**; **`conversation_insights`** → **N**; **`handoff_brief`** → **O**; **`notes`** → **P**. |
| Webhook | POST only | Optional **`doGet`** `?action=ping` for health checks. |
| Auth | Open URL | Optional query **`token`** when Script Property `WEBHOOK_SECRET` is set. |
| Apps Script | Menu “Start Calling” only | Optional second menu **AI SDR** + **Sidebar** HTML for internal scenario tests. |
| Voice tool | Minimal JSON body | Extend tool schema + prompt so bot sends **time + insights + handoff brief** when it has them. |
| Deploy | Old Web App version | **New deployment version** after any `Code.gs` edit. |

---

## 2. Sheet headers (row 1) — `AI SDR Leads Data`

| Col | Header |
|-----|--------|
| M | Planned time |
| N | Conversation insights |
| O | Handoff / demo brief |
| P | Notes |

**M** = one field for **demo slot or callback time**.  
**N** = bot/QA (how they spoke).  
**O** = AE prep (use case, volumes, CRM, budget if stated).  
**P** = short misc.

---

## 3. Voice tool — extra JSON keys (POST body)

| Key | Column | Notes |
|-----|--------|--------|
| `scheduled_time` (preferred) | M | Also accept: `planned_time`, `demo_slot`, `scheduled_slot`, `callback_slot`, `callback_time` |
| `conversation_insights` | N | Aliases: `call_quality_notes`, `interaction_summary` |
| `handoff_brief` | O | Aliases: `discovery_summary`, `demo_prep_notes` |
| `notes` | P | Misc |

**Rule:** If `demo_booked` = `Yes` or `status` = `Callback Required` and the user gave a time, send **`scheduled_time`** when posting the final update.

Existing aliases still OK: `follow_up` / `hand_over_to_agent`.

---

## 4. HTTP reminder

```http
POST {WEB_APP_URL}?phone={digits}[&token={SECRET}]
Content-Type: application/json
```

```bash
curl -sS -X POST "${WEB_APP_URL}?phone=${TEST_PHONE}" \
  -H "Content-Type: application/json" \
  -d '{"status":"Qualified","demo_booked":"Yes","follow_up_required":"No","handover_to_agent":"No","scheduled_time":"Mon 10:30","conversation_insights":"English, clear","handoff_brief":"WA+calls, ~50/day"}'
```

`GET {WEB_APP_URL}?action=ping` — optional health (add `&token=` if secret enabled).

---

## 5. Script properties (add if missing)

| Key | Use |
|-----|-----|
| `WEB_APP_URL` | After Web App deploy; simulations + sidebar |
| `TEST_PHONE` | Must exist in col A for menu/sidebar tests |
| `WEBHOOK_SECRET` | Optional; then require `token` on POST/GET |

(OBD keys unchanged: `COMPANY_ID`, `SECRET_TOKEN`, `PUBLIC_IVR_ID`, `OBD_API_KEY`.)

---

## 6. Prompt / LLM (delta)

- Before final tool call on **demo booked** or **callback**: ensure **`scheduled_time`** is filled when user gave a time.  
- On final update, send **`conversation_insights`** + **`handoff_brief`** from **actual** conversation only (no fabrication).  
- Full behavioural copy lives in the repo’s `prompts/shikha-voice-agent.md` if you need wording — not repeated here.

---

## 7. Implementation order (suggested)

1. Alter sheet columns **M–P**.  
2. Replace **`Code.gs`** with Appendix A (or merge `COL_` + `applyLeadPatch_` + `doGet` + `assertWebhookToken_` + menus if you have local changes).  
3. Add **HTML** file named **`Sidebar`** with Appendix B (optional).  
4. **Deploy → Web app → New version**; set `WEB_APP_URL`.  
5. Extend MyOperator tool body + prompt.  
6. `curl` or sidebar scenario 1 to verify row updates.

---

## Appendix A — `Code.gs` (full file, replace project script)

```javascript
/**
 * MyOperator AI SDR — Sheet-bound Apps Script
 *
 * Features:
 * - Menu: OBD dialer + sidebar panel for simulations
 * - doPost: update lead by ?phone= + JSON (all sample call-flow payloads)
 * - doGet: ?action=ping (health check for ops / voice platform diagnostics)
 * - Optional WEBHOOK_SECRET: require ?token= on POST/GET and on simulation UrlFetch
 * - Columns M–P: planned time, conversation insights, handoff brief, notes (see header block below)
 *
 * Script Properties (File → Project settings → Script properties):
 *   Required for dialer: COMPANY_ID, SECRET_TOKEN, PUBLIC_IVR_ID, OBD_API_KEY
 *   For simulations / sidebar tests: WEB_APP_URL, TEST_PHONE
 *   Optional security: WEBHOOK_SECRET
 *
 * Sheet tab: AI SDR Leads Data
 * Columns: A Phone, B Name, D Status, E demo_booked, F follow_up_required, G handover_to_agent,
 *          H handover_summary, I last_call_time, J/K OBD, L errors,
 *          M planned_time (demo OR callback), N conversation_insights (bot QA),
 *          O handoff_brief (demo/AE prep: use case, volumes), P notes (misc)
 */

var SHEET_NAME_ = 'AI SDR Leads Data';
var VALID_STATUSES_ = ['Not Called', 'Called', 'Qualified', 'Not Interested', 'Callback Required'];
var VALID_YES_NO_ = ['Yes', 'No'];

var COL_ = {
  NUMBER: 'A',
  STATUS: 'D',
  DEMO_BOOKED: 'E',
  FOLLOW_UP_REQUIRED: 'F',
  HANDOVER_TO_AGENT: 'G',
  HANDOVER_SUMMARY: 'H',
  LAST_CALL_TIME: 'I',
  OBD_CODE: 'J',
  OBD_UNIQUE_ID: 'K',
  ERROR: 'L',
  PLANNED_TIME: 'M',
  CONVERSATION_INSIGHTS: 'N',
  HANDOFF_BRIEF: 'O',
  NOTES: 'P'
};

/** Scenario payloads aligned with docs/SIMULATION.md (#1–#12). Index = scenario number. */
var SCENARIO_PAYLOADS_ = [
  null,
  { status: 'Qualified', demo_booked: 'Yes', follow_up_required: 'No', handover_to_agent: 'No' },
  {
    status: 'Called',
    demo_booked: 'No',
    follow_up_required: 'No',
    handover_to_agent: 'Yes',
    handover_summary: 'Requested human immediately'
  },
  {
    status: 'Callback Required',
    demo_booked: 'No',
    follow_up_required: 'Yes',
    handover_to_agent: 'No',
    handover_summary: 'Agent busy; callback offered'
  },
  { status: 'Not Interested', demo_booked: 'No', follow_up_required: 'No', handover_to_agent: 'No' },
  {
    status: 'Callback Required',
    demo_booked: 'No',
    follow_up_required: 'Yes',
    handover_to_agent: 'No',
    handover_summary: 'Customer requested callback'
  },
  {
    status: 'Called',
    demo_booked: 'No',
    follow_up_required: 'No',
    handover_to_agent: 'No',
    handover_summary: 'Budget below MyOperator floor; Heyo suggested'
  },
  {
    status: 'Called',
    demo_booked: 'No',
    follow_up_required: 'No',
    handover_to_agent: 'No',
    handover_summary: 'Unclear intent after re-context'
  },
  {
    status: 'Qualified',
    demo_booked: 'Yes',
    follow_up_required: 'No',
    handover_to_agent: 'No',
    handover_summary: 'Hindi-first; qualified + demo (language test outcome)'
  },
  {
    status: 'Called',
    demo_booked: 'No',
    follow_up_required: 'No',
    handover_to_agent: 'No',
    handover_summary: 'Interruption handling only; call continued (no final outcome yet)'
  },
  {
    status: 'Callback Required',
    demo_booked: 'No',
    follow_up_required: 'Yes',
    handover_to_agent: 'No',
    handover_summary: 'Interested; declined demo for now'
  },
  {
    status: 'Called',
    demo_booked: 'No',
    follow_up_required: 'No',
    handover_to_agent: 'No',
    handover_summary: 'Audio issues; partial conversation'
  },
  {
    status: 'Not Interested',
    demo_booked: 'No',
    follow_up_required: 'No',
    handover_to_agent: 'No',
    handover_summary: 'Wrong number or denied enquiry'
  }
];

function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('Initiate Calls')
    .addItem('Start Calling', 'triggerApiCalls')
    .addToUi();
  ui.createMenu('AI SDR')
    .addItem('Open control panel (sidebar)', 'aiSdr_showSidebar')
    .addSeparator()
    .addSubMenu(
      ui
        .createMenu('Run simulation (uses TEST_PHONE)')
        .addItem('1 Happy path — demo booked', 'sim01')
        .addItem('2 Human immediately', 'sim02')
        .addItem('3 Agent busy', 'sim03')
        .addItem('4 Not interested', 'sim04')
        .addItem('5 Soft callback', 'sim05')
        .addItem('6 Low budget', 'sim06')
        .addItem('7 Confused lead', 'sim07')
        .addItem('8 Language (Hindi) + demo', 'sim08')
        .addItem('9 Interruption (partial)', 'sim09')
        .addItem('10 Demo refused', 'sim10')
        .addItem('11 Audio / network', 'sim11')
        .addItem('12 Wrong number', 'sim12')
    )
    .addItem('POST test: active row phone + scenario 1', 'aiSdr_postSelectedRowScenario1')
    .addToUi();
}

function getProp_(key) {
  return PropertiesService.getScriptProperties().getProperty(key) || '';
}

function normalizePhone_(phone) {
  return phone ? phone.toString().replace(/^\+91/, '').replace(/\s/g, '').trim() : '';
}

function assertWebhookToken_(e) {
  var secret = getProp_('WEBHOOK_SECRET');
  if (!secret) return;
  var token = e.parameter.token ? e.parameter.token.toString() : '';
  if (token !== secret) {
    throw Object.assign(new Error('Unauthorized'), { httpStatus: 401 });
  }
}

/**
 * GET ?action=ping — JSON health (deploy Web App with GET if your platform probes URLs).
 * GET ?action=ping&token=... if WEBHOOK_SECRET is set.
 */
function doGet(e) {
  try {
    e = e || { parameter: {} };
    assertWebhookToken_(e);
    var action = (e.parameter.action || 'ping').toString().toLowerCase();
    if (action === 'ping' || action === 'health') {
      return buildResponse(200, 'AI SDR webhook OK', {
        time: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'),
        sheet: SHEET_NAME_,
        auth: getProp_('WEBHOOK_SECRET') ? 'token_required' : 'token_optional'
      });
    }
    return buildResponse(400, 'Unknown action. Use ?action=ping');
  } catch (err) {
    if (err.httpStatus === 401) return buildResponse(401, 'Unauthorized');
    return buildResponse(500, err.message || String(err));
  }
}

function doPost(e) {
  try {
    assertWebhookToken_(e);

    var phoneRaw = e.parameter.phone ? e.parameter.phone.toString().trim() : null;
    if (!phoneRaw) {
      return buildResponse(400, 'Missing required query parameter: phone');
    }

    var body = {};
    if (e.postData && e.postData.contents) {
      try {
        body = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        return buildResponse(400, 'Invalid JSON body: ' + parseErr.message);
      }
    }

    if (body.status && VALID_STATUSES_.indexOf(body.status) === -1) {
      return buildResponse(400, 'Invalid status. Allowed: ' + VALID_STATUSES_.join(', '));
    }

    var followUpVal = body.follow_up_required != null ? body.follow_up_required : body.follow_up;
    var handoverVal = body.handover_to_agent != null ? body.handover_to_agent : body.hand_over_to_agent;

    var yesNoFields = {
      demo_booked: body.demo_booked,
      follow_up_required: followUpVal,
      handover_to_agent: handoverVal
    };
    for (var field in yesNoFields) {
      if (yesNoFields[field] && VALID_YES_NO_.indexOf(yesNoFields[field]) === -1) {
        return buildResponse(400, 'Invalid value for ' + field + '. Allowed: Yes, No');
      }
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME_);
    if (!sheet) {
      return buildResponse(500, 'Sheet not found: ' + SHEET_NAME_);
    }

    var rowIndex = findRowByPhone_(sheet, phoneRaw);
    if (rowIndex === -1) {
      return buildResponse(404, 'No record found for phone: ' + phoneRaw);
    }

    var updates = applyLeadPatch_(sheet, rowIndex, body, followUpVal, handoverVal);

    var timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    sheet.getRange(COL_.LAST_CALL_TIME + rowIndex).setValue(timestamp);

    return buildResponse(200, 'Updated ' + updates + ' field(s) for phone: ' + phoneRaw, {
      row: rowIndex,
      last_call_time: timestamp
    });
  } catch (err) {
    if (err.httpStatus === 401) return buildResponse(401, 'Unauthorized');
    return buildResponse(500, 'Internal error: ' + (err.message || String(err)));
  }
}

function findRowByPhone_(sheet, phoneRaw) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var phones = sheet.getRange(COL_.NUMBER + '2:' + COL_.NUMBER + lastRow).getValues();
  var query = normalizePhone_(phoneRaw);
  for (var i = 0; i < phones.length; i++) {
    if (normalizePhone_(phones[i][0]) === query) return i + 2;
  }
  return -1;
}

/** Returns count of cells written. */
function applyLeadPatch_(sheet, rowIndex, body, followUpVal, handoverVal) {
  var updates = 0;
  if (body.status) {
    sheet.getRange(COL_.STATUS + rowIndex).setValue(body.status);
    updates++;
  }
  if (body.demo_booked) {
    sheet.getRange(COL_.DEMO_BOOKED + rowIndex).setValue(body.demo_booked);
    updates++;
  }
  if (followUpVal) {
    sheet.getRange(COL_.FOLLOW_UP_REQUIRED + rowIndex).setValue(followUpVal);
    updates++;
  }
  if (handoverVal) {
    sheet.getRange(COL_.HANDOVER_TO_AGENT + rowIndex).setValue(handoverVal);
    updates++;
  }
  if (body.handover_summary != null && body.handover_summary !== '') {
    sheet.getRange(COL_.HANDOVER_SUMMARY + rowIndex).setValue(body.handover_summary.toString());
    updates++;
  }
  var slot =
    body.scheduled_time ||
    body.planned_time ||
    body.demo_slot ||
    body.scheduled_slot ||
    body.callback_slot ||
    body.callback_time;
  if (slot != null && slot !== '') {
    sheet.getRange(COL_.PLANNED_TIME + rowIndex).setValue(slot.toString());
    updates++;
  }
  var insights = body.conversation_insights || body.call_quality_notes || body.interaction_summary;
  if (insights != null && insights !== '') {
    sheet.getRange(COL_.CONVERSATION_INSIGHTS + rowIndex).setValue(insights.toString());
    updates++;
  }
  var brief = body.handoff_brief || body.discovery_summary || body.demo_prep_notes;
  if (brief != null && brief !== '') {
    sheet.getRange(COL_.HANDOFF_BRIEF + rowIndex).setValue(brief.toString());
    updates++;
  }
  if (body.notes != null && body.notes !== '') {
    sheet.getRange(COL_.NOTES + rowIndex).setValue(body.notes.toString());
    updates++;
  }
  return updates;
}

function buildResponse(statusCode, message, extra) {
  var result = { status: statusCode, message: message };
  if (extra) Object.assign(result, extra);
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function triggerApiCalls() {
  var companyId = getProp_('COMPANY_ID');
  var secretToken = getProp_('SECRET_TOKEN');
  var publicIvrId = getProp_('PUBLIC_IVR_ID');
  var apiKey = getProp_('OBD_API_KEY');

  if (!companyId || !secretToken || !publicIvrId || !apiKey) {
    SpreadsheetApp.getUi().alert('Set Script Properties: COMPANY_ID, SECRET_TOKEN, PUBLIC_IVR_ID, OBD_API_KEY');
    return;
  }

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME_);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  var data = sheet.getRange('A2:B' + lastRow).getValues();

  for (var i = 0; i < data.length; i++) {
    var number = data[i][0];
    var customerName = data[i][1] ? data[i][1].toString().trim() : 'Unknown';
    var formattedNumber = '+91' + normalizePhone_(number);

    var payload = {
      company_id: companyId,
      secret_token: secretToken,
      type: '2',
      number: formattedNumber,
      public_ivr_id: publicIvrId,
      custom_customer_name: customerName
    };

    var options = {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-api-key': apiKey },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    try {
      var response = UrlFetchApp.fetch('https://obd-api.myoperator.co/obd-api-v1', options);
      var jsonResponse = JSON.parse(response.getContentText());
      sheet.getRange(COL_.OBD_CODE + (i + 2)).setValue(jsonResponse.code || '');
      sheet.getRange(COL_.OBD_UNIQUE_ID + (i + 2)).setValue(jsonResponse.unique_id || '');
    } catch (err) {
      sheet.getRange(COL_.ERROR + (i + 2)).setValue('Error: ' + err.message);
    }
  }
}

// --- Sidebar & simulations (callable from menu or HtmlService) ---

function aiSdr_showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar').setTitle('AI SDR').setWidth(320);
  SpreadsheetApp.getUi().showSidebar(html);
}

function aiSdr_getDiagnostics() {
  return JSON.stringify({
    webAppUrl: getProp_('WEB_APP_URL') ? 'set' : 'missing',
    testPhone: getProp_('TEST_PHONE') ? 'set' : 'missing',
    webhookSecret: getProp_('WEBHOOK_SECRET') ? 'set' : 'off'
  });
}

/** Run scenario 1–12 against TEST_PHONE (Script Properties). */
function aiSdr_runSimulation(scenarioId) {
  var id = parseInt(scenarioId, 10);
  if (id < 1 || id > 12 || !SCENARIO_PAYLOADS_[id]) {
    return JSON.stringify({ ok: false, error: 'scenario must be 1–12' });
  }
  try {
    var resp = simulationPost_(SCENARIO_PAYLOADS_[id]);
    var code = resp.getResponseCode();
    var text = resp.getContentText();
    return JSON.stringify({ ok: code >= 200 && code < 300, httpCode: code, body: text });
  } catch (err) {
    return JSON.stringify({ ok: false, error: err.message });
  }
}

/** POST scenario 1 payload using phone in column A of the active row (no TEST_PHONE needed). */
function aiSdr_postSelectedRowScenario1() {
  try {
    var phone = aiSdr_getPhoneFromActiveRow_();
    var resp = simulationPostWithPhone_(SCENARIO_PAYLOADS_[1], phone);
    SpreadsheetApp.getUi().alert('HTTP ' + resp.getResponseCode() + '\n' + resp.getContentText().substring(0, 500));
  } catch (err) {
    SpreadsheetApp.getUi().alert('Error: ' + err.message);
  }
}

function aiSdr_getPhoneFromActiveRow_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var row = sheet.getActiveCell().getRow();
  if (row < 2) throw new Error('Select a data row (row 2+)');
  var phone = sheet.getRange(COL_.NUMBER + row).getValue();
  if (!phone) throw new Error('No phone in column A');
  return phone;
}

function simulationPost_(payloadObj) {
  var phone = getProp_('TEST_PHONE');
  if (!phone) throw new Error('Set Script Property TEST_PHONE');
  return simulationPostWithPhone_(payloadObj, phone);
}

function simulationPostWithPhone_(payloadObj, phone) {
  var url = getProp_('WEB_APP_URL');
  if (!url) throw new Error('Set Script Property WEB_APP_URL');
  var sep = url.indexOf('?') === -1 ? '?' : '&';
  var q = 'phone=' + encodeURIComponent(normalizePhone_(phone));
  var token = getProp_('WEBHOOK_SECRET');
  if (token) q += '&token=' + encodeURIComponent(token);
  var fullUrl = url + sep + q;
  return UrlFetchApp.fetch(fullUrl, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payloadObj),
    muteHttpExceptions: true
  });
}

function sim01() {
  runSim_(1);
}
function sim02() {
  runSim_(2);
}
function sim03() {
  runSim_(3);
}
function sim04() {
  runSim_(4);
}
function sim05() {
  runSim_(5);
}
function sim06() {
  runSim_(6);
}
function sim07() {
  runSim_(7);
}
function sim08() {
  runSim_(8);
}
function sim09() {
  runSim_(9);
}
function sim10() {
  runSim_(10);
}
function sim11() {
  runSim_(11);
}
function sim12() {
  runSim_(12);
}

function runSim_(n) {
  try {
    var r = aiSdr_runSimulation(n);
    var o = JSON.parse(r);
    SpreadsheetApp.getUi().alert(o.ok ? 'OK scenario ' + n : 'Check: ' + (o.error || o.body || r));
  } catch (e) {
    SpreadsheetApp.getUi().alert(e.message);
  }
}

// Legacy names (editor runs) — keep for backwards compatibility
function runSimulation_qualifiedDemoBooked() {
  sim01();
}
function runSimulation_humanImmediate() {
  sim02();
}
function runSimulation_agentBusy() {
  sim03();
}
function runSimulation_notInterested() {
  sim04();
}
function runSimulation_softCallback() {
  sim05();
}
function runSimulation_lowBudget() {
  sim06();
}
function runSimulation_confusedLead() {
  sim07();
}
function runSimulation_demoRefusedQualified() {
  sim10();
}
function runSimulation_wrongNumber() {
  sim12();
}
```

---

## Appendix B — `Sidebar.html` (new Apps Script HTML file, name exactly `Sidebar`)

```html
<!DOCTYPE html>
<html>
  <head>
    <base target="_top" />
    <style>
      body { font-family: system-ui, sans-serif; font-size: 12px; margin: 10px; color: #202124; }
      h2 { font-size: 14px; margin: 0 0 8px; }
      .meta { color: #5f6368; margin-bottom: 10px; font-size: 11px; }
      button {
        display: block; width: 100%; margin: 4px 0; padding: 8px 10px;
        text-align: left; cursor: pointer; border: 1px solid #dadce0; border-radius: 6px;
        background: #fff;
      }
      button:hover { background: #f8f9fa; }
      #log {
        margin-top: 12px; padding: 8px; background: #f1f3f4; border-radius: 6px;
        white-space: pre-wrap; word-break: break-all; max-height: 200px; overflow-y: auto;
        font-size: 11px;
      }
      .row { display: flex; gap: 6px; margin-bottom: 8px; }
      .row button { flex: 1; text-align: center; font-size: 11px; padding: 6px; }
    </style>
  </head>
  <body>
    <h2>AI SDR — simulations</h2>
    <div class="meta" id="diag">Loading…</div>
    <div class="row">
      <button type="button" onclick="refreshDiag()">Refresh status</button>
    </div>
    <p style="margin:8px 0 4px;color:#5f6368;font-size:11px;">Uses Script Properties <code>WEB_APP_URL</code> + <code>TEST_PHONE</code> (+ optional <code>token</code>).</p>
    <button type="button" onclick="run(1)">1 Happy path — demo booked</button>
    <button type="button" onclick="run(2)">2 Human immediately</button>
    <button type="button" onclick="run(3)">3 Agent busy</button>
    <button type="button" onclick="run(4)">4 Not interested</button>
    <button type="button" onclick="run(5)">5 Soft callback</button>
    <button type="button" onclick="run(6)">6 Low budget</button>
    <button type="button" onclick="run(7)">7 Confused lead</button>
    <button type="button" onclick="run(8)">8 Language + demo</button>
    <button type="button" onclick="run(9)">9 Interruption (partial)</button>
    <button type="button" onclick="run(10)">10 Demo refused</button>
    <button type="button" onclick="run(11)">11 Audio / network</button>
    <button type="button" onclick="run(12)">12 Wrong number</button>
    <div id="log"></div>
    <script>
      function log(msg) {
        document.getElementById('log').textContent = msg;
      }
      function refreshDiag() {
        google.script.run
          .withSuccessHandler(function (json) {
            try {
              var d = JSON.parse(json);
              document.getElementById('diag').textContent =
                'WEB_APP_URL: ' + d.webAppUrl + ' | TEST_PHONE: ' + d.testPhone + ' | Secret: ' + d.webhookSecret;
            } catch (e) {
              document.getElementById('diag').textContent = json;
            }
          })
          .withFailureHandler(function (e) {
            document.getElementById('diag').textContent = String(e);
          })
          .aiSdr_getDiagnostics();
      }
      function run(id) {
        log('Running scenario ' + id + '…');
        google.script.run
          .withSuccessHandler(function (json) {
            log(json);
            try {
              var o = JSON.parse(json);
              if (!o.ok) log('FAIL\n' + JSON.stringify(o, null, 2));
            } catch (ignore) {}
          })
          .withFailureHandler(function (e) {
            log('Error: ' + e.message);
          })
          .aiSdr_runSimulation(id);
      }
      refreshDiag();
    </script>
  </body>
</html>
```

---

*If Appendix A ever drifts from the repo, `scripts/google-apps-script/Code.gs` in the project is the source of truth to diff against.*
