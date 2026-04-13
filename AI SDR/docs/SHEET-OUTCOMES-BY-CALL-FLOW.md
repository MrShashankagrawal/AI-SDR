# What shows up on the sheet — by call outcome

This sheet is your **single place to see what happened on each call**. When the voice bot (or a test) sends an update, it finds the row by **phone number** (column A) and fills in the fields below.

**Tab name:** `AI SDR Leads Data`

---

## The columns in plain English

| Column | Letter | What it means |
|--------|--------|----------------|
| Phone | **A** | The number that was called. Updates always match this row. |
| Name | **B** | Customer name (often filled when you start the dialer). |
| *(C is unused in the sample setup)* | C | — |
| **Status** | **D** | Overall stage of this lead after the call. |
| **Demo booked** | **E** | Did we book a product demo? **Yes** or **No**. |
| **Follow-up required** | **F** | Do we need to call them again soon? **Yes** or **No**. |
| **Handover to agent** | **G** | Did we try to pass them to a human? **Yes** or **No**. |
| **Handover / outcome note** | **H** | Short text: *why* we chose that path (e.g. “agent busy”, “low budget”). |
| **Last call time** | **I** | Date & time of the **last successful** sheet update (always refreshed when the bot posts). |
| OBD code | **J** | Technical code from the **outbound dial** (not from the bot conversation). |
| OBD call id | **K** | Id from the **outbound dial** system. |
| Error | **L** | If the **dialer** hit an error (not the same as “bad conversation”). |
| **Planned time** | **M** | **When** the next step happens: **demo slot** *or* **callback time** — should be filled whenever demo is **Yes** or status is **Callback Required** and the customer gave a time. |
| **Conversation insights** | **N** | **For improving the bot:** how they spoke — language mix, pace, interruptions, confusion, objections, tone. |
| **Handoff / demo brief** | **O** | **For the AE / next owner:** real use case, channels (calls / WhatsApp), rough volumes, CRM, team size, budget *if they said it* — so the demo starts informed. |
| **Notes** | **P** | Short extras that do not fit above (misc). |

**Remember:** **J, K, L** = dialer. **D–I** plus **M–P** = voice webhook when the call ends (or partial updates if you send them).

---

## The five “Status” values (column D)

| Status | In simple terms |
|--------|------------------|
| **Not Called** | We haven’t updated this row after a conversation yet (or it’s the default before first outcome). |
| **Called** | We spoke (or tried the flow) but they’re **not** fully qualified for a MyOperator demo, or the call ended in a “neutral” way. |
| **Qualified** | Good fit; conversation supports moving forward (often with demo booked **Yes**). |
| **Not Interested** | They said no, wrong number, or we politely ended — not worth chasing now. |
| **Callback Required** | They want us to call again later, or we couldn’t complete handover and need a follow-up. |

---

## Call flow → what you’ll typically see

Below is what the **sheet columns** look like when each **type of call** ends the way you expect. Empty cells mean “not sent in that update” or “unchanged”. **Last call time (I)** is set whenever a valid update hits that row.

---

### 1. Happy path — demo booked

*Serious lead, budget ok, agrees to a demo.*

| D | E | F | G | H | **M** | **N** | **O** | **P** |
|---|---|---|---|---|--------|--------|--------|--------|
| Qualified | Yes | No | No | e.g. *Demo booked* | **Mon 24 Mar, 10:30 AM** *(required when they agree a time)* | e.g. *English, clear, asked price early* | e.g. *WA+calls, ~50/day, manual, ~5–6k budget* | optional misc |

**How to read it:** **M** = when the demo is. **N** = training/QA. **O** = what the demo owner should know without re-asking everything.

---

### 2. Wants a human right away

*“Connect me to someone” — transfer attempted.*

| D Status | E Demo | F Follow-up | G Handover | H Note (example) |
|----------|--------|-------------|------------|-------------------|
| **Called** *(or Qualified if your ops policy says so)* | **No** | **No** | **Yes** | e.g. *Requested human immediately* |

**How to read it:** We escalated to a person; demo might still happen later depending on the agent.

---

### 3. Agent busy — offer callback

*Human requested but nobody available.*

| D | E | F | G | H | **M** | **N** | **O** |
|---|---|---|---|---|--------|--------|--------|
| Callback Required | No | Yes | No | *Agent busy; callback offered* | e.g. **Tomorrow 5pm** *(when they want retry)* | how the call felt | what they wanted from a human |

**How to read it:** **M** is when **your team** should call — same idea as a demo slot, but for callback.

---

### 4. Hard “no” / stop calling

*Not interested, stop calling, clear rejection.*

| D Status | E Demo | F Follow-up | G Handover | H Note |
|----------|--------|-------------|------------|--------|
| **Not Interested** | **No** | **No** | **No** | *(often empty)* |

**How to read it:** Do not push demos; respect the exit.

---

### 5. Interested but busy — call later

*“Call me tomorrow” / not now.*

| D | E | F | G | H | **M** | **N** | **O** |
|---|---|---|---|---|--------|--------|--------|
| Callback Required | No | Yes | No | *Customer requested callback* | **Their preferred time** (or best guess + note in H/P) | conversation quality | what they’re exploring + any volumes/CRM said |

**How to read it:** **M** should reflect *when* to ring them again; **O** saves discovery so the next caller is not blind.

---

### 6. Budget too low for MyOperator

*Below your floor; Heyo-type path.*

| D Status | E Demo | F Follow-up | G Handover | H Note (example) |
|----------|--------|-------------|------------|-------------------|
| **Called** | **No** | **No** | **No** | e.g. *Budget below MyOperator floor; Heyo suggested* |

**How to read it:** Contacted, but **not Qualified**; no demo booked on purpose.

---

### 7. Confused or vague — didn’t qualify

*They don’t remember enquiring; intent never cleared.*

| D Status | E Demo | F Follow-up | G Handover | H Note (example) |
|----------|--------|-------------|------------|-------------------|
| **Called** | **No** | **No** | **No** | e.g. *Unclear intent after re-context* |

**How to read it:** You spoke, but no solid pipeline stage. If your policy treats junk as closed, status could be **Not Interested** instead.

---

### 8. Hindi / Hinglish — still closes well

*Same as a good sale, language was Hinglish.*

| D Status | E Demo | F Follow-up | G Handover | H Note |
|----------|--------|-------------|------------|--------|
| **Qualified** | **Yes** | **No** | **No** | May include a tag like *Hindi-first…* in tests |

**How to read it:** Same business meaning as happy path; language doesn’t change the columns.

---

### 9. Interruptions only (mid-call)

*Customer kept cutting in; call still going or no final decision yet.*

| D Status | E Demo | F Follow-up | G Handover | H Note (example) |
|----------|--------|-------------|------------|-------------------|
| **Called** | **No** | **No** | **No** | e.g. *Interruption handling only…* *(often only in tests)* |

**How to read it:** Often there is **no** sheet row change until the call **ends** with a real outcome. If you only log “partial”, it looks like a light touch / incomplete outcome.

---

### 10. Likes the pitch but won’t take demo now

*Qualified interest, demo refused for now.*

| D | E | F | G | H | **M** | **O** |
|---|---|---|---|---|--------|--------|
| Callback Required | No | Yes | No | *Interested; declined demo for now* | when to follow up | strong **handoff brief** — they’re warm; capture use case for next touch |

**How to read it:** **O** matters most here so the next call does not sound cold.

---

### 11. Bad line / can’t hear

*Audio issues; call may end without a win.*

| D Status | E Demo | F Follow-up | G Handover | H Note (example) |
|----------|--------|-------------|------------|-------------------|
| **Called** | **No** | **No** | **No** | e.g. *Audio issues; partial conversation* |

**How to read it:** You tried; consider a retry later if policy allows.

---

### 12. Wrong number / never signed up

| D Status | E Demo | F Follow-up | G Handover | H Note (example) |
|----------|--------|-------------|------------|-------------------|
| **Not Interested** | **No** | **No** | **No** | e.g. *Wrong number or denied enquiry* |

**How to read it:** Same bucket as hard exit for ops — don’t keep dialing the same way.

---

### Opening the call — “not a good time” / permission no

*Customer declines the conversation at the start.*

| D Status | E Demo | F Follow-up | G Handover |
|----------|--------|-------------|------------|
| **Not Interested** | **No** | **No** | **No** |

**How to read it:** Polite shutdown; aligned with your prompt’s early exit.

---

## Quick cheat sheet

| If the call was… | Status (D) | Demo (E) | Follow-up (F) | Also fill when possible |
|------------------|------------|----------|----------------|-------------------------|
| Demo booked | Qualified | Yes | No | **M** = slot · **N** = how they spoke · **O** = use case / volumes |
| Call back later | Callback Required | No | Yes | **M** = when to call · **N** + **O** if you learned anything useful |
| Said no / wrong # | Not Interested | No | No | **N** optional (e.g. abrupt / polite) |
| Spoke, no fit / no demo | Called | No | No | **O** helps if there was real discovery |
| Agent busy / human path | Varies | Usually No | Often Yes | **M** = promised callback time |

---

## The three “story” columns (M, N, O) — who uses them

| Column | Who reads it | What good looks like |
|--------|----------------|----------------------|
| **M — Planned time** | Ops / dialer owner | A real **date + time** (or clear phrase like “Tomorrow 4pm”) for **demo** or **callback**. |
| **N — Conversation insights** | Product / voice team | Honest observations to **tune prompts, ASR, or flow** — not a sales pitch. |
| **O — Handoff / demo brief** | AE / SDR next step | **Facts from the call** so the demo starts with context (use case, volume, stack). |

**P — Notes** is for anything else (tiny reminders). **Do not** duplicate **O** into **N**: **N** = how they *spoke*; **O** = what they *need*.

---

## Where the numbers come from

1. **You** (or imports) fill **A** and **B**.
2. **Start Calling** fills **J, K** (and **L** if the dial API errors).
3. **End of call (webhook)** updates **D–H**, always refreshes **I**, and should fill **M–P** when the bot collected them (see [`prompts/VOICE-TOOL-SCHEMA.md`](../prompts/VOICE-TOOL-SCHEMA.md)).

For the exact JSON the bot should send for each test scenario, see [`SIMULATION.md`](SIMULATION.md). For column letters and API details, see [`INTEGRATION.md`](INTEGRATION.md).
