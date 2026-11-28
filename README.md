# CampusFest 2025 — Growth Strategy & Command Center

**Author:** Ramavath Laxman (`23MT10041`)  
**Chosen City:** Bengaluru, India  
**Primary Track:** Challenge A — Attendee Growth (with Cross-Dataset Sponsor Intelligence from Dataset B)  
**Live App (Vercel):** https://risa-growth-center-laxman.vercel.app  
**GitHub Repository:** https://github.com/laxmanr-wq/risa-labs-growth-apm-Ramavath-Laxman  
**Supabase Project:** `campusfest-growth-center` (`rcxoeqwiupnrpjnsiyae`, `ap-south-1`)

---

## 1. Deliverables Included

1. **Three-Slide Strategy PDF:** [`RISA_Growth_Strategy_3_Slides.pdf`](./RISA_Growth_Strategy_3_Slides.pdf)
   - Slide 1: *How High Can You Aim?* (Bengaluru justification, audience TAM sizing, quantitative funnel model: Historical vs. Base Case 2,600 vs. Stretch 3,200).
   - Slide 2: *Where Will You Place Your Bets?* (ICE-U prioritization framework, 5 ranked strategies, explicit deprioritization of Paid Social, flat-fee Creators, and cold Sponsor outbound).
   - Slide 3: *How Will You Know What's Working?* (Critical variables, leading indicators, Scale/Change/Stop thresholds, and closed-loop Growth Center + AI Copilot workflow).
2. **Working Growth Command Center (`growth-center/`):**
   - Full-stack React + TypeScript + Tailwind + Express + persistent JSON-backed operational database (`growth-center/data/state.json`).
   - Covers both **Attendee Growth (`Attendee Dataset.xlsx`)** and **Sponsor Pipeline & Activations (`Sponsor Dataset.xlsx`)**.
   - Includes **Snapshot Date Time-Travel (`2025-01-15` to `2025-04-20` IST)**, **Attribution Model Switch**, **Campaign & Task Management**, **What-If Budget Reallocation Simulator**, **Reset to Original Dataset**, and an **Embedded AI Growth Analyst & Copilot**.
3. **This `README.md`:** Methodology, data hygiene rules, exact calculations, assumptions, prioritization framework, AI copilot verification, setup instructions, and limitations.

---

## 2. Data Hygiene & Verification (Both Datasets)

Raw Excel files were extracted via [`growth-center/scripts/extract_datasets.py`](./growth-center/scripts/extract_datasets.py) into deduplicated ISO8601 (`+05:30`) JSON seeds (`seed_attendee.json` and `seed_sponsor.json`), strictly enforcing every rule in `Read me` and `Field guide`:

### A. Attendee Dataset (`Attendee Dataset.xlsx`)
- **Deduplication by Stable ID:**
  - `Daily Marketing`: 483 raw rows → **481** unique `activity_id` (2 import retries removed).
  - `Registration History`: 5,911 raw rows → **5,907** unique `history_id` (4 duplicates removed).
  - `Check-ins`: 3,390 raw rows → **3,370** unique `event_id` (20 duplicates removed).
  - `People`: 3,685 unique `person_id`; `Registrations`: 2,840 unique `registration_id`; `Interest & Engagement`: 11,650 unique `interaction_id`.
- **External Person Filtering:**
  - `3,625` `external` people (3,500 campaign + 125 walk-ins); excluded `40` `internal`, `10` `staff`, and `10` `test` records from external attendee KPIs.
- **Latest Full-State History & Snapshot Time-Travel:**
  - Selecting any date `D` filters all tables at `<= D 23:59:59+05:30` and takes the latest `Targets`, `Registration History`, `Brand Qualification`, and `Opportunity History` version per entity, preventing future outcome leakage.
- **Verified Attendance Definition:**
  - Only check-ins with `result = 'admitted'` AND `verification = 'verified'` for `external` people count as unique verified external visitors: **2,050** unique visitors (`1,925` registered + `125` walk-ins; Day 1: `1,430`, Day 2: `1,345`, Both days: `725`; Scanner: `1,885`, Manual: `240`).
  - Excluded from admitted visitors: `50` `denied` and `30` `pending/unverified` external check-ins.
- **Net Spend Ledger:**
  - Includes 4 negative vendor credit entries (totaling `-₹6,500` on Apr 10, 16, 18), yielding **₹2,74,000** net spend against the revised **₹3,00,000** budget (`₹26,000` unspent).
- **Attribution Definitions Supported:**
  - `first_touch` (default): Attributes leads, registrations, and verified visitors to `people.first_campaign_id`.
  - `checkin_touch`: Attributes verified check-in visitors to `checkins.campaign_id`.

### B. Sponsor Dataset (`Sponsor Dataset.xlsx`)
- **Deduplication:** Removed `3` duplicate `interaction_id`, `1` duplicate `history_id` in `Brand qualification`, and `2` duplicate `history_id` in `Opportunity history`.
- **Verified Funnel Metrics:**
  - `180` brands → `60` qualified (vs `55` revised goal) → `58` opportunities (`₹45,40,000` proposed) → **`24` confirmed partnerships** (vs `28` revised goal, `-4` short) = **`₹22,40,000` reported confirmed value**.
  - **Cold vs. Warm Bifurcation:** `SC01` Brand Discovery Email (507 touches), `SC03` LinkedIn (161 touches), and `SC06` Revival (114 touches) produced **0 confirmed deals**. `SC02` Warm Partner Introductions (8 deals, ₹7.85L), `SC04` Partner Interest Form (7 deals, ₹6.70L), and `SC05` Creator Network Referrals (9 deals, ₹7.85L) produced **100% (24/24)** of confirmed partnerships.
  - **Cross-Dataset Activations (`Sponsor activations`):** `Beardo` → `Creator Partners` (`C03`), `Mosaic Mobility` → `College Partnerships` (`C04`), `Maple Devices` → `Community Groups` (`C07`). Per `Read me`, these record observational associations only, not causal incremental uplift.

---

## 3. Historical Funnel Math & Channel Economics

| Campaign | Spend (₹) | Ext Leads | Ext Regs | Confirmed | Visitors | CPA (₹) | Lead→Vis | Show Rate | Opt-Outs (Rate) | Decision |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `C05` Student Referrals | 19,000 | 410 | 350 | 320 | **275** | **69.1** | 67.1% | 85.9% | 14 (3.4%) | **SCALE** |
| `C06` Organic Search | 14,000 | 290 | 250 | 225 | **195** | **71.8** | 67.2% | 86.7% | 11 (3.8%) | **SCALE** |
| `C04` College Partnerships | 31,000 | 500 | 450 | 420 | **385** | **80.5** | **77.0%** | **91.7%** | 16 (3.2%) | **SCALE** |
| `C07` Community Groups | 16,000 | 250 | 200 | 185 | **165** | **97.0** | 66.0% | 89.2% | 10 (4.0%) | **SCALE** |
| `C01` Campus Ambassadors | 42,000 | 600 | 520 | 480 | **390** | **107.7** | 65.0% | 81.3% | 18 (3.0%) | **SCALE** |
| `C02` Paid Social | **93,000** | 960 | 680 | 580 | **340** | **273.5** | 35.4% | 58.6% | **117 (12.2%)** | **STOP / CUT** |
| `C03` Creator Partners | **59,000** | 490 | 350 | 290 | **175** | **337.1** | 35.7% | 60.3% | 43 (8.8%) | **CHANGE / CO-FUND** |
| Walk-ins / Unattributed | 0 | 125 | 0 | 0 | **125** | 0.0 | — | — | 0 | **CAPTURE** |
| **Total (External)** | **2,74,000** | **3,625** | **2,800** | **2,500** | **2,050** | **133.7** | 56.6% | 77.0%* | **229 (6.3%)** | Gap: **-150 vis** |

*\*Registered show-up rate = 1,925 / 2,500 = 77.0% (575 confirmed registrants did not check in).*

---

## 4. Prioritization Framework & Key Assumptions

- **Framework (`ICE-U`):** Each strategy is scored on Impact (visitor volume lift), Confidence (historical evidence strength), and Ease (8-week execution speed), normalized against Unit CPA.
- **Sourced Facts vs. Modeled Assumptions:**
  - *Sourced Facts:* All baseline counts, spend ledger, check-in verification splits, opt-outs, and sponsor deal stages come directly from the two Excel files.
  - *Modeled Assumptions:* Bengaluru student TAM (~150K), 2-day venue capacity ceiling (3,500), 15% diminishing-returns discount (`0.85x`) on scaled destination channels in the budget simulator, and projected lift from WhatsApp/QR no-show recovery (`77% → 83–85%` show rate).

---

## 5. Embedded AI Growth Analyst Architecture & Testing

The AI Copilot (`growth-center/server/copilot.mjs`) uses a **two-tier grounded architecture**:
1. **Zero-Config Deterministic Analyst (Default):** Executes real-time aggregations over the persisted `state.json` + seed records, respecting the active `asOfDate` and `attribution` mode. Any mutation in the UI (pausing a campaign, shifting budget, editing targets, updating tasks) immediately changes chatbot outputs.
2. **Optional Live Gemini Grounded Mode:** Users can paste a Gemini API key in the UI key popover (`gemini-2.5-flash`) to get open-ended LLM synthesis over the exact live JSON context.
3. **Human-in-the-Loop Execution:** Requests to pause campaigns, reallocate budget, update targets, or create tasks return structured `proposedActions` cards that execute **only** after the user clicks **Confirm & Execute**.
4. **Uncertainty & Missing-Data Guardrail:** Deterministically detects and declines questions unsupported by the schema (attendee demographics/college names, bank cash receipt proof, causal sponsor uplift, venue/Wi-Fi costs, weather).

### Sample Verification Prompts (or click **Demo Flow** in the AI Analyst header)
- **Diagnostics:** *"Where are the biggest bottlenecks in our attendee funnel?"*
- **Multi-Turn Follow-Up:** *"Tell me about Paid Social"* → *"What is its opt-out rate and CPA?"*
- **Budget Constraint Stress-Test:** *"What if our marketing budget is cut to ₹2,00,000?"*
- **Simulation + Execution:** *"What if we reallocate ₹45,000 from Paid Social to College Partnerships?"* → **Confirm & Execute** → verify dashboard CPA & visitor counts update and persist across reload.
- **Cross-Dataset Sponsor:** *"Which sponsor channels actually converted and how do activations link?"*
- **Missing Data (Expected Refusal):** *"What is the bank cash receipt status and attendee college breakdown?"*

---

## 6. Setup, Running Locally & Deployment

### Prerequisites
- Node.js `v20+` (verified on `v26.13.1`)
- Python `3.10+` (only needed if re-running `scripts/extract_datasets.py`)

### Run Full-Stack App (Production Single-Server Mode)
```bash
cd "growth-center"
npm install
npm run build
npm start
```
Then open **http://localhost:3001** in your browser.

### Development Mode (Hot Reload Frontend + API)
```bash
# Terminal 1 (API on :3001)
cd "growth-center" && npm run dev:server

# Terminal 2 (Vite UI on :5173)
cd "growth-center" && npm run dev:client
```

### Public Cloud Deployment (Vercel + Supabase PostgreSQL)
1. **Create Supabase Database:**
   - Create a free project at [supabase.com](https://supabase.com), open **SQL Editor**, and run [`growth-center/supabase/schema.sql`](./growth-center/supabase/schema.sql) (creates `growth_config`, `campaign_overrides`, `growth_tasks`, `sponsor_opp_overrides`, and `growth_audit_log`).
   - Copy your `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_ANON_KEY`).
2. **Deploy to Vercel:**
   - Import `laxmanr-wq/risa-labs-growth-apm-Ramavath-Laxman` in [vercel.com/new](https://vercel.com/new).
   - Set **Root Directory** to `growth-center` (uses [`growth-center/vercel.json`](./growth-center/vercel.json) + serverless entry [`growth-center/api/index.mjs`](./growth-center/api/index.mjs)).
   - Add environment variables `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (and optional `GEMINI_API_KEY`).
   - Click **Deploy** — the header badge automatically switches to `DB: Supabase Postgres`.
- **Render Alternative:** Connect repo root on [render.com](https://render.com) via [`render.yaml`](./render.yaml).

---

## 7. Tools, Plans, Sources & Known Limitations

| Tool / Library | Plan / License | Source / Link | Reused, Built & Verified |
|---|---|---|---|
| **React 19 + Vite 6 + TypeScript** | Open-source (MIT) | [react.dev](https://react.dev) / [vite.dev](https://vite.dev) | Built custom SPA (`App.tsx`, `FunnelAndCharts.tsx`, `SponsorView.tsx`, `CopilotDrawer.tsx`); type-checked (`tsc --noEmit`) & bundled cleanly. |
| **Tailwind CSS v4 + Lucide React** | Open-source (MIT / ISC) | [tailwindcss.com](https://tailwindcss.com) | Used for dark command-center styling & UI icons. |
| **Node.js v26 + Express 4** | Open-source (MIT) | [expressjs.com](https://expressjs.com) | Built custom analytics, snapshot time-travel, budget simulator, persistence (`state.json`), and grounded AI Copilot engine (`server/analytics.mjs`, `server/copilot.mjs`). |
| **Google Gemini API (`gemini-2.5-flash`)** | Free Tier (Optional) | [aistudio.google.com](https://aistudio.google.com) | Optional browser-stored key integration for open-ended synthesis; zero-key deterministic grounded analyst runs by default and passes all verification tests. |
| **Supabase PostgreSQL (`@supabase/supabase-js`)** | Free Tier | [supabase.com](https://supabase.com) | Created project `rcxoeqwiupnrpjnsiyae`; built relational schema [`growth-center/supabase/schema.sql`](./growth-center/supabase/schema.sql) and dual-mode adapter (`server/storage.mjs`) with local/tmp fallback. |
| **Vercel Serverless + Vite Hosting** | Hobby (Free) | [vercel.com](https://vercel.com) | Deployed live to [risa-growth-center-laxman.vercel.app](https://risa-growth-center-laxman.vercel.app) via [`vercel.json`](./growth-center/vercel.json) & [`api/index.mjs`](./growth-center/api/index.mjs); verified `HTTP 200` on `/`, `/api/health`, `/api/dashboard`, `/api/sponsors`, and `/api/copilot/chat`. |
| **Python 3 (`zipfile`/`xml`) + Google Chrome Headless** | Standard / Local Free | Assignment Excel workbooks | Built `scripts/extract_datasets.py` to parse & deduplicate `Attendee Dataset.xlsx` & `Sponsor Dataset.xlsx`; rendered `RISA_Growth_Strategy_3_Slides.pdf` (verified 3 pages). |

### Source Files Referenced
- [RISA Labs Growth APM Assignment.pdf](./RISA%20Labs%20Growth%20APM%20Assignment.pdf)
- [Attendee Dataset.xlsx](./Attendee%20Dataset.xlsx) & [Attendee Dataset.xlsx - Field guide.pdf](./Attendee%20Dataset.xlsx%20-%20Field%20guide.pdf)
- [Sponsor Dataset.xlsx](./Sponsor%20Dataset.xlsx)

### Known Limitations
- `state.json` provides local file persistence (ideal for local demos; swap with SQLite/Supabase for multi-user cloud concurrency).
- Budget simulator applies a uniform 15% diminishing-returns discount (`0.85x`) rather than a channel-specific saturation curve.
- Because `Sponsor Dataset.xlsx` has no bank-settlement dates or marketing cost column, Sponsor ROI is tracked on reported partnership value rather than net cash margin.
