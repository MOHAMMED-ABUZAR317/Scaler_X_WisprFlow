# BolBill

![BolBill banner](assets/bolbill-banner.svg)

**Speak, and the bill is done.** A voice-first, multilingual shop-management PWA for India's neighborhood retailers.

The shopkeeper manages the shop. BolBill turns spoken or typed requests into visible, step-by-step work, with approval gates before sensitive actions.

| Hackathon submission item | Status |
|---|---|
| Codebase and Docker Compose | Included; see [Run with Docker](#run-with-docker) |
| Public source repository | [MOHAMMED-ABUZAR317/Scaler_X_WisprFlow](https://github.com/MOHAMMED-ABUZAR317/Scaler_X_WisprFlow) — confirm the repository is public before submitting |
| YouTube walkthrough | [(https://youtu.be/e-cHnrkic9k?si=zL-U7IqjfCdvLieR)] |
| Idea deck | **Pending:** add the public deck URL or attach the deck |
| Public deployed app | [(https://scalerxwisprflow-production.up.railway.app/)] |

> **Before submission:** replace the team and link placeholders below. The app can be run locally now, but this repository does not contain a recorded video or a market-sizing deck.

## 1. Project identity

- **Project:** BolBill
- **Tagline:** *Bol do, bill ho gaya.* / *Speak, and the bill is done.*
- **Hackathon:** Wispr Flow Hackathon
- **Official track/theme:** [Add the track name from the event]
- **Team name:** [Add team name]
- **Team members:** [Add names, roles, and profile links]
- **Repository:** [MOHAMMED-ABUZAR317/Scaler_X_WisprFlow](https://github.com/MOHAMMED-ABUZAR317/Scaler_X_WisprFlow)
- **Logo:** [PWA icon](icons/icon-512.png)

## 2. Problem

Small neighborhood retailers often handle billing, inventory, supplier follow-up, customer credit (*udhaar*), and daily totals while serving customers. Re-entering the same information across a paper ledger, calculator, and messaging app adds friction and makes it easier to miss a stock warning or misstate a balance.

BolBill is designed for owner-operated Indian kirana shops where:

- The person doing the work may be serving a queue at the same time.
- Product and customer names may be spoken in English, Hindi, Telugu, or Hinglish.
- A keyboard-heavy workflow or a reliable internet connection cannot be assumed.
- Sending a message or placing an order should remain the shopkeeper's decision.

These are the product's design assumptions, not a claim that every shop has the same workflow. BolBill is a prototype and has not been validated as a replacement for a shop's accounting, tax, or point-of-sale system.

## 3. Solution

The shopkeeper can say or type a request such as:

> “Ramesh bought 2 kg rice, 1 litre oil and 3 soaps. Make his bill, record 200 rupees UPI, put the rest on credit and send his receipt on WhatsApp.”

BolBill parses the request locally, builds a visible mission, performs the reversible steps, and pauses for approval before opening the WhatsApp draft. The user can review the plan, edit or reject approval-gated actions, and undo supported local changes.

### What is innovative about this prototype

- **Voice-first, not voice-only:** typed commands are available when speech recognition is unavailable or inconvenient.
- **Visible plans instead of a black box:** each recognized request becomes a sequence of named steps and results.
- **Human approval at the boundary:** external messages, supplier orders, price changes, credit write-offs, and record deletion are treated as sensitive.
- **Local-first data:** the app has no BolBill server or account system; the browser stores each user's data on that device.
- **Multilingual intent matching:** a hand-written rules-and-synonyms parser handles English, Hindi, Telugu, and common Hinglish phrases.

**AI/ML disclosure:** there is no LLM, hosted model, or machine-learning inference in this codebase. “AI shop manager” is the product framing; command understanding is a deterministic JavaScript parser.

## 4. Features

### Home

- Voice button, typed command box, example commands, daily KPI tiles, and the latest mission.
- Warm glass-and-orange voice panel with animated sound bars and microphone rings.
- English, Hindi, and Telugu interface labels; light and dark themes.

### Missions and approvals

- Sale/billing, restock, report, and payment-reminder missions.
- Step-by-step status, result details, and mission history.
- Approve, edit where supported, or reject sensitive steps.
- Undo for supported local operations. An external message already sent by a user cannot be recalled.

### Shop operations

- **Stock:** searchable products, quantities, reorder thresholds, supplier assignment, and price editing.
- **Customers:** customer records, outstanding credit, settlement, and ledger views.
- **Invoices:** GST breakdown from the configured demo rates, payment split, receipt view, print, and WhatsApp hand-off.
- **Suppliers:** low-stock scan and editable purchase-order drafts grouped by supplier.
- **Reports:** sales, bill count, cash/UPI/credit split, expenses, estimated gross margin/profit, top items, and low-stock information.
- **Settings:** shop details, language/theme preferences, install hints, and demo-data reset.

### Speech, offline, and privacy behavior

- **Speech input:** browser `SpeechRecognition` / `webkitSpeechRecognition`, when available and permitted.
- **Speech output:** browser `speechSynthesis`, when available.
- **Fallback:** text input remains usable if speech recognition is unsupported or permission is denied.
- **Offline shell:** the service worker caches the app files after the first successful load. Speech recognition, speech synthesis, and WhatsApp hand-off may still need browser/platform support or connectivity.
- **Data:** saved in the browser's `localStorage` under `bolbill.v1`; it is not synchronized to other devices.

## 5. Demo and visuals

![BolBill home screen](docs/screenshots/bolbill-home.png)

### Links

- **Local Docker demo:** `http://localhost:8080/` after starting Compose.
- **Public live app:** [Add URL if deployed; otherwise leave unlisted]
- **Walkthrough video (required by the hackathon):** [Add public YouTube URL]
- **Idea deck (required by the hackathon):** [Add public deck URL or attach the deck]

### Architecture

```mermaid
flowchart LR
    U[Shopkeeper] -->|voice or typed request| UI[Vanilla JS PWA]
    UI -->|transcript when supported| SR[Browser SpeechRecognition]
    SR --> UI
    UI --> P[Rule-based parser]
    P --> O[Mission orchestrator]
    O --> T[Cashier · Stock · Customer · Supplier · Finance]
    T --> DB[Data layer]
    DB --> LS[(Browser localStorage)]
    O -->|steps and status| UI
    O -->|sensitive step| A[Human approval]
    A --> O
    UI -->|spoken reply when supported| VO[Browser speechSynthesis]
    UI -->|user opens prepared link| WA[WhatsApp wa.me]
```

There is **no application server API or shared database**. Docker runs Nginx to serve the static files; the browser runs the business logic and stores the data.

### Typical workflow

```mermaid
sequenceDiagram
    actor Shopkeeper
    participant UI as BolBill UI
    participant Parser
    participant Mission as Orchestrator
    participant Store as Browser localStorage
    Shopkeeper->>UI: Speak or type a request
    UI->>Parser: Normalize language, quantities, products, intent
    Parser-->>Mission: Parsed intent and entities (or clarification)
    Mission->>Store: Run and persist allowed local steps
    Mission-->>UI: Show plan, progress, and result
    Mission-->>UI: Pause when a sensitive action needs approval
    Shopkeeper->>UI: Approve, edit, or reject
    UI->>Mission: Record decision
    Mission->>Store: Continue approved local work
    UI-->>Shopkeeper: Show completion and available undo
```

## 6. Technology stack and dependencies

| Area | Implementation |
|---|---|
| UI | Plain HTML, CSS, and classic JavaScript; no framework or build step |
| Intent parsing | In-repository JavaScript rules, product aliases, number-word mappings, and clarification logic |
| Browser persistence | `localStorage` with an in-memory session fallback if storage is blocked |
| Voice | Browser Web Speech APIs (`SpeechRecognition`/`webkitSpeechRecognition`, `speechSynthesis`) |
| PWA | Web App Manifest and service worker |
| Container web server | Nginx Alpine image, serving static files on port 8080 |
| Orchestration | Docker Compose v2 |
| CI/deployment | GitHub Actions for GitHub Pages; Docker-based Railway deployment; static hosting configuration for Netlify and Vercel |

### External dependencies, costs, and availability risks

- BolBill itself does not call a paid API and requires **no API key**.
- Speech recognition is browser-provided. Browser support, recognition quality, network use, privacy terms, and availability depend on the browser and operating system; some implementations may use the browser vendor's service.
- Speech synthesis depends on installed browser/OS voices. Hindi and Telugu voices may not be installed on every device.
- WhatsApp integration creates a `wa.me` link with a pre-filled message. The user must have connectivity and a suitable WhatsApp client/account and must press **Send**.
- Docker image builds need access to the configured container registry to pull the Nginx base image. Running the built container does not require BolBill credentials.
- There is no measured market-size figure in this repository. Add a sourced addressable-market estimate and assumptions to the hackathon deck rather than using an unsourced number.

## 7. Data, APIs, and system behavior

### Data model

The seeded browser database contains:

- `shop`: shop name, owner, GSTIN, phone, address, language, and theme.
- `products`: product name/aliases, unit, selling price, cost, stock, reorder threshold, GST rate, supplier, and last purchase price.
- `customers`: name, phone, language, notes, and outstanding credit.
- `suppliers`: name, phone, and supplied product list.
- `invoices`: line items, taxable amount, GST breakdown, payments, balance, and status.
- `expenses`, `missions`, `payments`, and invoice/mission counters.

The demo seed currently provides 20 products, 5 customers, 3 suppliers, 30 historical invoices, and 5 expenses. **Settings → Reset demo data** removes the current BolBill browser database and re-seeds it.

### API architecture

There are no BolBill HTTP endpoints, backend API, database server, or authentication service. The browser modules call each other directly:

1. `Parser` turns a request into an intent and entities.
2. `Orchestrator` builds and runs a serializable mission.
3. Tool modules perform billing, stock, customer, supplier, and finance operations.
4. `DB` persists the resulting state in `localStorage`.

### Reports and tax calculations

Invoice line amounts and GST breakdowns are computed from the product's configured GST rate and tax-inclusive price. Reports derive totals from the locally stored invoices and expenses. Profit is an estimate based on saved/last-purchase costs less expenses; it is not a certified accounting result, GST return, or tax filing.

## 8. Installation and deployment

### Run with Docker Compose (recommended)

**Prerequisites:** Docker Engine or Docker Desktop with the Compose v2 plugin. No Node installation, package install, API key, or build tool is required.

```sh
git clone https://github.com/MOHAMMED-ABUZAR317/Scaler_X_WisprFlow.git
cd Scaler_X_WisprFlow
cp .env.example .env
docker compose up --build -d
docker compose ps
```

Open **http://localhost:8080/**. The container runs Nginx as the unprivileged `nginx` user, exposes port 8080, uses a read-only root filesystem, drops Linux capabilities, and has an HTTP health check.

Windows PowerShell equivalent for the environment file:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
docker compose ps
```

Useful commands:

```sh
docker compose logs -f bolbill   # follow web-server logs
docker compose restart bolbill
docker compose down              # stop and remove the container/network
docker compose build --no-cache  # rebuild the image from source
```

The host port is configurable with the `PORT` environment variable. For example, set `PORT=8090` in `.env`, then run `docker compose up --build -d` and open `http://localhost:8090/`. Nginx continues to listen on port 8080 inside the container.

If Compose reports that it cannot connect to the Docker API, start Docker Desktop or the Docker Engine and wait until it is ready, then rerun the command. If the host port is already in use, choose another `PORT` in `.env`.

### Environment variables and API keys

| Name | Required | Default | Purpose |
|---|---:|---:|---|
| `PORT` | No | `8080` | Host port mapped to container port 8080 |
| API keys | No | — | The current app has no server-side or third-party API key configuration |

Do not add real credentials to the frontend: static JavaScript is delivered to every browser. Browser speech services are provided by the browser platform, not configured with a BolBill key.

### Run without Docker

Serve the repository root with any static HTTP server. For example:

```sh
python3 -m http.server 8080
```

Then open `http://localhost:8080/`. On Windows, `py -m http.server 8080` is also commonly available. Opening `index.html` directly may render the UI, but service workers require HTTPS or a trusted localhost origin.

### Deploy publicly

For a public link, use HTTPS so browsers can enable the service worker and microphone features. Docker Compose serves HTTP and is intended for local/container hosting; terminate TLS at a trusted reverse proxy or hosting platform.

- **Railway (recommended Docker host):**
  1. Push this repository, including `Dockerfile`, `compose.yaml`, and `docker/nginx.conf`, to GitHub. Make sure Railway can access the repository.
  2. In Railway, create a project and deploy from the GitHub repository. Use the repository root as the service root; Railway detects the root `Dockerfile` and builds the app with Docker.
  3. In the service's **Variables** tab, set `PORT=8080`. BolBill's Nginx listens on port 8080 inside the container; this tells Railway which port to use for routing and deployment health checks.
  4. In **Settings → Networking → Public Networking**, generate a domain and use target port **8080** if Railway asks for one. Railway provides HTTPS for its generated domain.
  5. Wait for the deployment to become healthy, then open the generated domain and test the home screen and one core flow.

  No API keys or database service are needed. Railway builds the Dockerfile; keep `docker compose up --build` as the required local run documented above. This prototype stores shop data in each visitor's browser, so it does not sync across devices or visitors.
- **Docker host:** build and run this Compose service behind an HTTPS reverse proxy. Configure the public host's firewall and TLS separately.
- **GitHub Pages:** `.github/workflows/deploy.yml` publishes the repository root on pushes to `main` or `master`. Enable **Settings → Pages → Build and deployment → GitHub Actions** and confirm the resulting URL.
- **Netlify:** `netlify.toml` sets the repository root as the publish directory.
- **Vercel:** `vercel.json` configures static hosting and response headers.

The frontend is static and publicly inspectable. A public deployment does not create user accounts or isolate data on a shared server: each visitor's data stays in that visitor's browser storage.

## 9. Project structure

```text
.
├── assets/
│   └── bolbill-banner.svg        # README/project banner
├── docker/
│   └── nginx.conf                # Static server, headers, MIME, and cache policy
├── icons/
│   ├── icon-192.png              # PWA/browser icon
│   ├── icon-512.png
│   └── icon-maskable-512.png
├── js/
│   ├── app.js                    # Screens, rendering, event routing, and Web Speech
│   ├── data.js                   # Seed data and localStorage persistence
│   ├── i18n.js                   # English, Hindi, and Telugu UI strings
│   ├── orchestrator.js           # Mission plans, step runner, approvals, and undo
│   ├── parser.js                 # Rule-based multilingual intent/entity parser
│   ├── pwa.js                    # Service-worker registration
│   ├── tools.js                  # Cashier, stock, customer, supplier, finance, permissions
│   └── util.js                   # Dates, currency, escaping, and WhatsApp/telephone links
├── docs/
│   └── screenshots/
│       └── bolbill-home.png      # Home-screen screenshot
├── .dockerignore
├── .env.example
├── .github/workflows/deploy.yml  # Static checks and GitHub Pages deployment
├── compose.yaml
├── Dockerfile
├── index.html                   # App shell
├── manifest.json                # Installable PWA metadata
├── netlify.toml
├── README.md
├── styles.css                   # Responsive design system and themes
├── sw.js                        # Offline app-shell cache
└── vercel.json
```

## 10. Working demonstration

1. Start the app using Docker Compose or a local static server.
2. Use **Settings** to choose English, Hindi, or Telugu. Start with the seeded demo data.
3. On a supported browser, allow microphone access and tap the microphone; otherwise type the same request into **Your command**.
4. Try:

   ```text
   Ramesh bought 2 kg rice, 1 litre oil and 3 soaps. Make his bill, record 200 rupees UPI, put the rest on credit, update stock and send his receipt on WhatsApp.
   ```

5. Review the mission steps. With the demo prices, the invoice total is ₹390; ₹200 is recorded as UPI, ₹190 remains on credit, and stock is reduced by the requested quantities.
6. The receipt step pauses for approval. Approving opens a prepared WhatsApp hand-off; it does not send automatically.
7. Check the created invoice, customer credit, stock levels, mission history, and available undo action.

Other useful commands:

```text
Check what needs restocking and prepare orders for my suppliers.
How did my shop perform today?
Remind customers with pending payments.
What is Ramesh's balance?
Add 20 kg rice to stock.
```

## 11. Innovation and potential impact

BolBill explores whether a shopkeeper can express common shop tasks in everyday language and still retain control over the result. The differentiator is the combination of language-tolerant input, visible task plans, and explicit approval gates—not a claim of autonomous accounting or a proprietary AI model.

Potential benefits to validate with shopkeepers include less repeated typing, easier visibility into credit and stock, and fewer interruptions between billing and shop administration. The prototype has not yet been measured in a live retail setting.

**Addressable market:** this README intentionally makes no unsupported market-size claim. The idea deck should state the geography, eligible business definition, source/date, calculation, and assumptions used for TAM/SAM/SOM.

## 12. Testing and validation

### Automated checks currently in the repository

The GitHub Actions workflow checks required static files and runs `node --check` over the JavaScript modules. It then deploys the static site to GitHub Pages. **There is no checked-in unit, integration, or automated browser test suite**, so there is no repeatable “87/87 tests” result to report.

Run the syntax checks locally:

```sh
node --check js/util.js
node --check js/i18n.js
node --check js/data.js
node --check js/parser.js
node --check js/tools.js
node --check js/orchestrator.js
node --check js/app.js
node --check js/pwa.js
node --check sw.js
```

Validate Docker configuration and start the container:

```sh
docker compose config
docker compose up --build -d
docker compose ps
```

### Manual acceptance checklist

- Test the sample sale from a fresh demo-data reset and confirm the invoice/payment/credit/stock figures.
- Confirm message/order/price-change approval gates pause before the external or sensitive action.
- Try a Hindi or Telugu request and a typed request with microphone permission denied.
- Check light/dark mode, the eight screens, invoice print view, and mobile layouts.
- Load once online, then test cached app-shell behavior offline; do not expect browser speech or WhatsApp to work offline.
- Confirm the container health status is `healthy` and inspect `docker compose logs`.

Responsive UI, language/theme behavior, the core home interactions, and the container configuration should be rechecked in the target browsers before a hackathon demo. Browser/API behavior varies by device; manual checks are not a substitute for an automated regression suite.

## 13. Security, privacy, and reliability

- **No authentication or server-side tenant boundary:** do not expose this prototype as a shared system for real merchant accounts.
- **Browser storage is not encrypted by BolBill:** `localStorage` is accessible to scripts running on the same origin and can be removed by the user or browser. There is no backup, sync, or server recovery.
- **Speech privacy:** microphone access is permission-gated by the browser. Review the browser/OS speech-recognition privacy terms; recognition may depend on the vendor's service.
- **Human hand-off:** WhatsApp messages are pre-filled links and require the user to send. BolBill does not send messages on its own.
- **Static deployment:** the Nginx container runs non-root with read-only root filesystem, dropped capabilities, no-new-privileges, and basic security headers. TLS must be terminated by the deployment platform/reverse proxy.
- **Content Security Policy:** the container policy allows same-origin scripts and inline styles because the existing UI uses style attributes; it permits HTTPS connections for browser speech-service compatibility. Review it if adding external scripts or integrations.
- **Offline fallback:** the service worker caches the static shell after a successful load. Business data remains in browser storage, separate from the container image.
- **Safe failure:** when speech recognition is unavailable, the text input remains available. When intent is uncertain, the parser can ask for clarification rather than silently proceeding.

This Docker setup makes the static prototype reproducible to run; it does **not** make BolBill a production-ready accounting service. Before handling real customer or financial records, add authentication, server-side authorization, encrypted transport/storage, backups and recovery, audit controls, validated tax/accounting logic, and a reviewed privacy policy.

## 14. Roadmap

1. Validate usability and speech accuracy with kirana shopkeepers in English, Hindi, Telugu, and Hinglish.
2. Add export/import and encrypted backup/restore for local records.
3. Add a secure, opt-in backend only if multi-device sync is required; define tenancy, auth, retention, and audit controls first.
4. Validate invoice/tax behavior with qualified domain experts before making compliance claims.
5. Explore barcode-assisted billing and user-controlled UPI QR workflows.
6. Add automated parser, business-rule, offline, and end-to-end browser tests.

## 15. Team and credits

- **Team:** [Add official team name]
- **Members and roles:** [Add each member, role, and GitHub/profile link]
- **Acknowledgements:** browser Web Speech APIs, PWA standards, and the open-source Nginx container used to serve the static app.

Please add market research sources, product-validation evidence, and any third-party assets or licenses used in the hackathon deck.

## 16. License and contact

- **License:** MIT — see [LICENSE](LICENSE).
- **Project repository:** [MOHAMMED-ABUZAR317/Scaler_X_WisprFlow](https://github.com/MOHAMMED-ABUZAR317/Scaler_X_WisprFlow)
- **Contact:** [Add a team contact email or public profile]
- **Support/issues:** use the repository's GitHub Issues after confirming repository visibility and issue settings.
