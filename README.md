# BolBill — *"Bol do, bill ho gaya."*

**A voice-first AI shop manager for Indian small businesses.**

> The shopkeeper manages the shop. BolBill manages the work.

BolBill is a single-page, installable PWA that turns one spoken sentence — in **English, Hindi, Telugu or Hinglish** — into a complete, visible, step-by-step business mission: bill a customer, restock from suppliers, close the day's accounts, or chase pending credit. Sensitive steps stop and wait for a human tap. Everything is stored on the device in `localStorage`; there is no backend, no paid API and no account.

---

## Why it exists

A kirana shopkeeper does not want a dashboard. They want to say *"Ramesh bought 2 kg rice, 1 litre oil and 3 soaps, record 200 rupees UPI, put the rest on credit"* and get on with the queue at the counter.

BolBill is built on three beliefs:

1. **Voice first, but never voice only.** If `SpeechRecognition` is missing, the text box is a complete path to every feature.
2. **The plan must be visible.** Every command becomes a numbered step list the shopkeeper can watch, edit and veto — not a black box that silently moves money.
3. **Trust is a feature.** Sending a message, placing an order, changing a price or writing off credit always requires an explicit **Approve**.

---

## What it does

| Mission | Say something like | What BolBill does |
|---|---|---|
| **A · Customer transaction** | "Ramesh bought 2 kg rice, 1 litre oil and 3 soaps. Make his bill, record 200 rupees UPI, put the rest on credit, update stock and send his receipt on WhatsApp." | Finds the customer → prices the items → calculates ₹390 → builds a GST invoice → records ₹200 UPI → adds ₹190 to credit → reduces stock → drafts the WhatsApp receipt and **waits for approval** |
| **B · Restock** | "Check what needs restocking and prepare orders for my suppliers." | Scans stock vs reorder level → compares 14-day sales velocity and last purchase price → groups items by supplier → suggests quantities → drafts one editable PO per supplier → approval before anything is sent |
| **C · Daily report** | "How did my shop perform today?" | Sales, bill count, cash/UPI/credit split, expenses, estimated profit, top 5 items, pending credit, low-stock warnings, actions completed — with a chart and a spoken summary |
| **D · Payment reminders** | "Remind customers with pending payments." | Lists debtors → drafts a polite reminder in each customer's own language → approval → one `wa.me` link per customer |
| **Quick commands** | "Add 20 kg rice to stock" · "What is Ramesh's balance?" · "How much sugar is left?" · "Change oil price to 160" · "Add expense 500 electricity" | Single-step missions, with price changes gated behind approval |

All four missions and every quick command work **typed in English, Hindi, Hinglish and Telugu**.

---

## Safety model

| Auto-allowed | Needs your approval |
|---|---|
| Reading data, calculations, creating draft invoices, drafting purchase orders, recording a payment you asked for, adding stock, adding an expense | Sending any message, placing any supplier order, changing a price, writing off credit, deleting records |

Every action lands in the **Mission Centre** history with a timestamp and result. Invoices, stock changes, credit entries, price changes and expenses are all reversible through **Undo** (operations are replayed in reverse order). Ambiguity is never resolved by guessing: the parser asks **one** short question and waits.

---

## Tech

- **No build step.** Plain HTML + CSS + classic `<script>` files. Open `index.html` and it runs — from a static host, a USB stick, or `file://`.
- **No backend, no paid APIs.** Data lives in `localStorage` behind a try/catch data layer that falls back to in-memory for the session if storage is blocked.
- **Voice in:** Web Speech API (`SpeechRecognition`), language-selectable `en-IN` / `hi-IN` / `te-IN`.
- **Voice out:** `speechSynthesis` replies in the selected language.
- **Command understanding:** a hand-written, rule-based intent parser (`js/parser.js`) — number words in three languages, per-product synonym map, and segment-based quantity extraction so `"3 soaps"` never steals the `"1 litre"` belonging to oil. **No LLM is called at runtime.**
- **PWA:** `manifest.json` + service worker + icons, standalone display, offline app shell.
- **A11y/UX:** 48px minimum touch targets, high contrast, full light/dark themes, Indian digit grouping (`₹1,00,000`).

---

## Run it locally

No dependencies to install.

```bash
# any static server works
python3 -m http.server 8080
# then open http://localhost:8080
```

A service worker needs `http://localhost` (or HTTPS) — opening the file directly still works, minus the offline shell.

Demo data (20 products, 5 customers, 3 suppliers, 30 invoices across the last 14 days, 3 of them today, expenses) is seeded on first launch. **Settings → Reset demo data** restores it.

---

## Deploy

The repository root **is** the site. No build command, no output directory.

**GitHub Pages** — already wired in `.github/workflows/deploy.yml`: push to `main`, then enable *Settings → Pages → Source: GitHub Actions*. Site appears at `https://<user>.github.io/<repo>/`.

**Netlify** — `netlify.toml` is included. Drag the folder into Netlify, or connect the repo (publish directory `.`, build command empty).

**Vercel** — `vercel.json` is included. `vercel --prod` from the repo root.

**Cloudflare Pages** — framework preset *None*, build command empty, output directory `/`.

Because all asset paths are relative (`./js/app.js`), the app works from a domain root *and* from a sub-path.

---

## Architecture

```
index.html            app shell (topbar, sidebar/bottom nav, mount points)
styles.css            design system — saffron / green / navy, light + dark
manifest.json         PWA manifest
sw.js                 offline shell (cache-first for the shell, network-first after)
icons/                192 / 512 / maskable app icons
js/util.js            ₹ + Indian number formatting, dates, wa.me / tel links
js/i18n.js            every UI label and spoken reply, in en / hi / te
js/data.js            localStorage data layer + deterministic demo seed
js/parser.js          rule-based intent parser (en · hi · te · Hinglish)
js/tools.js           Cashier · Stock · Customer · Supplier · Finance + Permissions
js/orchestrator.js     command → plan → run → approve → summarise → undo
js/app.js             rendering, routing, voice, events
```

**One orchestrator, five tools.** `app.js` only renders and routes. `Orchestrator` builds a *data-driven* step plan (`step.exec.kind` + args), so a plan is serialisable, survives a reload, and each step is testable in isolation. It runs the plan through the tool modules and halts on any step flagged `sensitive`. The auto-vs-approval rule lives in exactly one place (`Permissions` in `js/tools.js`) instead of being scattered through the UI.

**Data model:** `shop`, `products` (name, aliases, unit, GST-inclusive price, stock, reorder, last purchase, supplier), `customers` (credit balance + ledger), `suppliers`, `invoices` (GST back-calculated per line, cash/UPI/credit split, status), `expenses`, `missions` (steps, approvals, undo ops), `payments`.

---

## Acceptance tests

Verified in a headless Chromium session driving the real UI — **87/87 checks pass**:

- Mission A on the exact demo command: invoice ₹390, ₹200 UPI recorded, Ramesh's credit ₹190, rice 40→38, oil 8→7, soap 25→22, WhatsApp **not** opened before approval and opened once after; no duplicate invoice on re-approval.
- Mission B lists oil plus the other low-stock items, grouped by supplier, with editable quantities that persist.
- Mission C figures reconcile against the stored invoices (sales, bill count, cash, UPI, credit).
- The same commands parse and execute in Hindi and Hinglish; Telugu parses correctly.
- Ambiguous input ("Ramesh bought 5 kg") asks one question and creates **zero** records.
- No horizontal scrolling on any of the 8 screens at 360px, 390px and 1440px.
- Service worker active, shell precached, app shell renders with the network switched **off**.
- No console errors.

---

## Limits worth knowing

- `SpeechRecognition` is Chromium-only today. Firefox has no implementation; the app detects this, says so, and falls back to the text box. Hindi/Telugu recognition depends on the OS/browser voice packs.
- WhatsApp is opened via `wa.me` with the message pre-filled — the shopkeeper presses *send*. That is deliberate: BolBill never sends anything on its own.
- `localStorage` is per-device and cleared with browser data. Export/backup is a natural next step.
- Hinglish and mixed-script commands are handled by keyword + synonym matching; a genuinely novel phrasing may fall through to "I did not understand that", which is the safe failure mode.

---

## Roadmap

Real GST filing export · UPI QR on the printed bill · multi-device sync (a tiny server is all it needs) · Hindi/Telugu keyboard-first command palette · barcode scan-to-bill.

---

## License

MIT — see [LICENSE](LICENSE).

Built for the Wispr Flow hackathon.
