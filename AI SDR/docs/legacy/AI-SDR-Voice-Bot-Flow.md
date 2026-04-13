# AI SDR Voice Bot — Inbound Lead Flow (Team Reference)

> **Note:** This document describes an **older inbound branching** flow. The current **outbound** agent policy lives in [`../../prompts/shikha-voice-agent.md`](../../prompts/shikha-voice-agent.md); planning and simulations are in [`../`](../).

**Purpose:** Qualify leads and book demos. Individual vs business upfront; leading questions for AI; every path → demo.  
**Pricing:** From model prompt (1-year plan, per month). **Features:** From KB + Excel.

---

## 1. Opening — Ask cleverly

1. **"Hello, I'm calling from MyOperator regarding your inquiry — is this a good time?"**
2. **"Could you give me a quick idea of your setup — are you with a company or exploring for yourself?"** *(Gauges business vs individual while gathering basic context.)*
   - **For myself / Individual** → Thank them. Exit. **Mark as Junk.**
   - **With a company / For my business** → **"What solution are you primarily looking for today?"** → continue flow.

---

## 2. Intent → Branch

| Intent | Next step |
|--------|-----------|
| Existing customer | Route to Support. If they want demo, book it. |
| WhatsApp only | → [WhatsApp-only flow](#3-whatsapp-only-lead) |
| Calls only **or** WhatsApp + Calls | → [Calls / WhatsApp + Calls flow](#4-calls--whatsapp--calls-lead) *(same flow; for call-only intent, pitch Sedan/SUV without overloading WhatsApp info)* |
| AI Agents / AI-Bots | → [AI Agent flow](#5-ai-agent-lead) |
| Enterprise setup | → [Enterprise / Custom flow](#6-enterprise--custom-lead) |
| Unsure | Re-ask: **"Are you looking for calling, WhatsApp, or AI-Bots?"** → re-segment. |
| Still unclear after re-ask | Exit and **mark junk**. |

---

## 3. WhatsApp-only lead

- Ask: **How many WhatsApp messages per day?** (1–50 / 51–200 / 201–500 / 500+)
- Ask: **How many team members will use WhatsApp?** (1 / 2–5 / 6–10 / 10+)
- **Very low budget (e.g. ~₹1k)?**
  - **Yes** → Thank you. Exit. **Cancel lead.**
  - **No** → Recommend **Compact**. Tell: **price from ₹2,500/mo (1-yr), 3 users. Pricing can be decided after demo.**  
  - Tell features: **1 number, Shared WhatsApp Inbox, Campaigns & Analytics, Missed Calls, Click-to-WhatsApp Ads.**  
  - **"Would you like me to schedule a quick demo?"** → Collect time, name, email, phone → Confirm.

**Pricing (model prompt):** Compact **₹2,500/month** (1-year plan). 3 users included.

---

## 4. Calls / WhatsApp + Calls lead 
 
**If intent was “call only”:** Pitch Sedan/SUV by volume **without overloading WhatsApp** — lead with calling, IVR, recording, channels; mention WhatsApp only briefly as part of the plan if needed.

- Ask: **How many calls (and WhatsApp messages, if relevant) per day?** (Under 50 / 50–200 / 200+)
- **Under 50** → Recommend **Sedan.** Tell: **₹5,000/mo 1-yr.** *Call-only pitch:* 10 users, 4×2 channels, unlimited calls, IVR, Call Recording, Basic Report. *Call+WhatsApp pitch:* Calling + WhatsApp, IVR, Call Recording, Basic Report. → Offer demo.
- **50–200** → **"Do you use a CRM or need call–CRM sync?"**
  - **Yes** → **Enterprise (custom).** Explain: open-ended, we tailor. No fixed plan. Scope & pricing after demo. → AI interest Q → Offer demo.
  - **No** → **SUV.** Tell: **₹15,000/mo.** *Call-only pitch:* Web Panel, Advanced Report, Multilevel IVR, CRM, Webhooks (don’t overload with WhatsApp). *Call+WhatsApp pitch:* WhatsApp+Calls one dashboard, Advanced reports, IVR & smart routing, API & Webhooks. → AI interest Q → Offer demo.
- **200+** → **SUV or Custom Enterprise.** Tell SUV features or explain custom (call-focused for call-only intent). → **"Would you be interested in learning about AI bots for calls and WhatsApp?"** → Offer demo.

**Pricing (model prompt):** Sedan **₹5,000/month**, SUV **₹15,000/month** (1-year plan).

---

## 5. AI Agent lead

- Ask: **Which channel — Voice Agents, Chat Agents, or Both?**
- Ask: **Business name and industry?**
- Recommend **AI-first plan.** Tell: **Chatbot ₹10,000/mo (2k conversations); Voicebot ₹1,80,000 for 6 months — 5,000 mins each month included.** Platform, training, 10hr onboarding.  
- **"Would you like me to schedule a quick demo with our specialist?"** → Collect details → Confirm.

**Pricing:** Chatbot **₹10,000/month** (2,000 conversations). Voicebot **₹1,80,000 for 6 months** — 5,000 minutes each month included.

---

## 6. Enterprise / Custom lead

- **Not a fixed plan.** Ask: **Roughly how many calls per day?** (500–1000 / 1000–5000 / 5000+)
- Ask: **How many agents will use the system?** (10–20 / 20–50 / 50+)
- Explain: **Enterprise is custom. We tailor to your scale and needs. No fixed plan — scope and pricing after demo.**
- **"Would you like me to schedule a demo with our enterprise team?"** → Collect details → Confirm.

---

## 7. Leading question — AI bots (when call volume 50+)

- Ask: **"Would you be interested in learning about AI bots for calls and WhatsApp?"**
- **Yes** → Mention AI in recommendation, then offer demo.
- **No** → Recommend plan by volume only, offer demo.

---

## 8. Plan features & pricing (say after recommending)

| Plan | Price (1-yr, per month) | Features to tell |
|------|--------------------------|------------------|
| **Compact** | ₹2,500 | 1 number, Shared WhatsApp Inbox, Campaigns & Analytics, Missed Calls, Click-to-WhatsApp Ads. 3 users. |
| **Sedan** | ₹5,000 | Everything in Compact + Unlimited calls, IVR, Call Recording, Basic Report. 10 users, 4×2 channels. Balances calling, WhatsApp, basic automation. |
| **SUV** | ₹15,000 | Everything in Sedan + Web Panel, Advanced Report, Multilevel IVR, CRM, Webhooks. 10 users, 10×2 channels. WhatsApp+Calls one dashboard, IVR & smart routing, API & Webhooks. |
| **Enterprise** | Custom | Open-ended. We tailor. No fixed plan. Scope & pricing after demo. |
| **AI Agents** | Chatbot ₹10,000/mo (2k conv). Voicebot **₹1,80,000 for 6 months** (5k mins each month included) | Platform, training, 10hr onboarding. Voice / Chat / Both. |

---

## 9. Demo booking (every qualified lead)

- **"Would you like me to schedule a quick demo?"**
- Collect: **Preferred time, Name, Email, Phone**
- Confirm booking.

---

## 10. Rules

- **No internal-only steps** (no "Pricing video", "Connect / Check Plans").
- **WhatsApp-only:** Do not push Heyo. If budget ~₹1k → cancel lead. Else ₹2,500, pricing after demo, try to book demo.
- **Enterprise:** Always explain it’s custom, open-ended; no fixed plan.
- **Unclear intent after one re-ask** → Exit and **mark junk**.

---

*MyOperator AI SDR — Inbound flow. Pricing from model prompt; features from KB + Excel. Compact / Sedan / SUV = fixed plans; Enterprise = custom.*
