# WasteWise — Snap. Recycle. Earn.

AI recycling rewards app. Create an account, scan a bottle, can, paper or glass item with your camera, earn points, redeem rewards.
**Everything runs on one computer with no internet**: the AI scanner, the AI helper, the fonts and the database are all inside this folder.

```
WasteWise/
├── start.bat        Double-click: starts WasteWise on http://localhost:4000 and opens the browser
├── START HERE.txt   Short guide for a new computer
├── frontend/        React + TanStack Router + Tailwind (the website); dist/ = the built site
├── backend/         Node.js + Express: serves the website and the API on one address
│   ├── ai-models/wastewise_classifier/  the scanner model trained in ml/ (TrashNet, 6 materials)
│   ├── ai-models/mobilenet_v2/          generic fallback model, used if the trained one is removed
│   └── .env         settings: AI_MODE, PORT, HOST, SAVE_TRAINING_PHOTOS
├── database/        SQLite: schema.sql, seed.sql, and wastewise.db
├── runtime/         node (Node.js), llama (llama.cpp, runs the AI model), llm-model-vl (Qwen3-VL 8B + vision part, 5.4 GB), llm-model (older text-only Qwen3 8B, backup)
├── ml/              Python 3.12 + TensorFlow training pipeline, notebook, TrashNet data, reports
├── docs/            WasteWise_Project_Documentation.pdf and its source
├── runtime/node/    Node.js for Windows x64, so nothing needs installing
└── tools/           run-tests.bat, reset-database.bat, start-dev.bat
```

**Full documentation:** [docs/WasteWise_Project_Documentation.pdf](docs/WasteWise_Project_Documentation.pdf) — how every part was
built, with diagrams, screenshots, training results and tests. Rebuild it after changes with `py -3 docs/source/build_docs.py`.

**Scanner model:** trained on TrashNet plus 370 real-world brand photos (Coca-Cola, Pepsi, Fanta, Sprite, and brands popular in Egypt: Nestlé Pure Life, Hayat, Siwa, Safi, Aqua Delta, Big Cola, Sting, Schweppes, Birell, Fayrouz, Rani, Monster, Red Bull, foul and tuna tins…), 86.4% test accuracy, 85.5% on real-world photos (see [ml/README.md](ml/README.md)).

**Training your own scanner (ML project):** put photos in `ml/dataset/photos/<item>/`, open `ml/notebook.bat` (or run
`ml/train.bat`), and restart the backend. Full guide: [ml/README.md](ml/README.md).

## 1. Run it

Double-click **`start.bat`**. It uses the Node.js in `runtime/node` (or an installed Node.js 22.13+), starts one server
that serves both the website and the API, and opens **http://localhost:4000**. Close its window to stop.

The site listens only on this computer (`HOST=127.0.0.1`). Built website files are cached by the browser for good
(their names change with every build), the scanner model is loaded and warmed up at start, and the database uses
WAL mode, so pages and scans are fast after the first second.

**Editing the code:** `tools/start-dev.bat` runs the back end with auto-restart and the website with instant reload
on http://localhost:5173. After changing the front end, rebuild the served site with `npm run build` in `frontend/`
(start.bat also builds it automatically if `frontend/dist` is missing).

**On phones (no internet needed):** connect the laptop and the phones to the same Wi-Fi (a phone's hotspot works, no
mobile data is used), then start WasteWise with `start-for-phones.bat` instead of `start.bat`. It opens the **Open on a
phone** page with a QR code to scan. The first time, allow Node.js through the Windows firewall when asked. On phones
the site has an app-style bottom tab bar; "Use camera" opens the phone's camera app (the live camera view needs HTTPS,
which isn't available over plain Wi-Fi), and "Add to Home Screen" gives WasteWise its own icon. With
`start-for-phones.bat` anyone on that Wi-Fi can open the site; `start.bat` keeps it to the laptop only.

## 2. Sign in

- **Demo account** (145 points and 18 past scans, good for presenting): `demo@wastewise.local`, password `wastewise123`
- **Support staff account** (answers tickets in the Support inbox): `support@wastewise.local`, password `support123`
- Or press **Sign in → Create an account**. New accounts start at 0 points.

**Help Center:** the Contact page is a help centre: 24 articles in 6 topics (in `database/help_articles.sql`), a search box
that shows matching articles as you type (press Enter to ask the AI, which answers from the articles and links the one it used),
article pages at `/help/<article>`, and the message form below. To change the articles, edit `help_articles.sql`, then either run `tools\reset-database.bat` (rebuilds the
database: created accounts are deleted) or add a schema-version step that reloads it (see `backend/src/config/database.js`).

**Support tickets:** a Contact message becomes a ticket with an instant answer from the helper. Staff reply in the
Support inbox (headset icon); the sender sees replies under My tickets (message icon, with an unread badge), can reply
back, and either side can close it. Everything happens inside the site: no email, so it works offline.

Guests can browse Home, Leaderboard, Rewards, About and Contact, and ask the helper. Scanning, the Dashboard and redeeming need an account.

## 3. Using it with no internet

Nothing in the running site goes online in the default `AI_MODE=offline`:

| Part | How it works offline |
|---|---|
| Scanner | Your trained model if `ml/train.py` has exported one, otherwise the generic MobileNet v2 in `backend/ai-models`. Run by TensorFlow.js (WebAssembly) on this computer, about 0.2 s per photo. |
| AI helper | **Qwen3-VL 8B**, an AI vision-language model running on this computer through llama.cpp (`runtime/llama`, `runtime/llm-model-vl`). It also gives the scanner a second opinion. It starts with the website, uses the graphics card if there is one, and answers only from facts read from the database. If it isn't available, the built-in rule-based helper (`LocalAgentService`) answers instead. |
| Fonts and icons | Bundled from `node_modules` |
| Database | SQLite file in `database/` |

**Moving it to another computer without internet:** copy the whole `WasteWise` folder (a USB drive or a zip both work).
`runtime/node` (Node.js), `backend/node_modules` (packages) and `frontend/dist` (the built site) must come along; nothing
needs installing. The computer must be Windows 64-bit (Intel/AMD). `ml/.venv` only works on the computer it was made on;
the website doesn't need it (see `ml/README.md` to set up training elsewhere).

**How the offline scanner decides:** the trained model recognises six materials (cardboard, glass, metal, paper,
plastic, trash), not exact sizes, so:
- it **never awards points by itself**: it shows its guesses, most likely first, and you tap the exact item
- the look-alike material is always offered too (glass ↔ plastic, metal → glass/plastic), because that's its most common mistake
- "trash", or nothing clear → you can pick the item from the full list
- every item you confirm is saved as a correctly-labelled training photo; `ml/train.py` learns from them

(If the trained model is removed, the generic MobileNet v2 is used the same way, mapping its ImageNet classes to items.)

The Dashboard records which of the three happened for each scan (`method`: ai, confirmed, manual).

**The offline AI helper (Qwen3-VL 8B):** the chat bubble is answered by Qwen3-VL 8B (Alibaba, Apache 2.0 licence), a vision-language
model that runs on this computer through llama.cpp. The website starts it automatically and stops it when you close the
window; the first answer comes after a few seconds of loading. It never sees the internet and can't change anything: with every question
the back end sends it the live facts (items and points, rewards, help articles, and the signed-in user's own points and rank)
and tells it to answer only from them, so it can't invent points. It replies in English or Arabic.
It needs about 6 GB of graphics memory or RAM (16 GB RAM laptops are fine). If it can't start (see `runtime/llama.log`),
or you set `LLM_URL=off` in `backend/.env`, the rule-based helper answers instead.

**Scanner second opinion (HybridVisionService):** the same Qwen3-VL model also reads scan photos. The trained scanner looks
first (0.2 s); if it is less than 99% sure, Qwen3-VL looks at the photo too (a few seconds), reads labels and brands, and its
material is listed first. The user still confirms the item. On 277 test photos neither model trained on: trained model 87.0%,
Qwen3-VL 92.4%, both together 94.6% (all 15 real-world photos right; the Fury bottle the scanner called 98% glass is now plastic).
If the model isn't running, scans use the trained model alone. To go back to the text-only Qwen3 8B, delete or rename
`runtime/llm-model-vl` (the vision part is then not loaded and scans use the trained model alone).
**Online mode (optional):** set `AI_MODE=gemini` and `GEMINI_API_KEY` in `backend/.env` to use Google Gemini for both scanning and the helper. Needs internet.

## Tests

```
cd backend
npm test
```

69 automated tests cover accounts, every module, both helpers, the real offline scanner model, a model exported from Python, and saving training photos.
They use a throwaway database, so they never change your data, and need no internet.

## Architecture (MVC)

The back end follows **Model–View–Controller** with a service layer. The **views** are the React pages in `frontend/src/routes`.

```
backend/src/
├── server.js            starts the API
├── app.js               builds the Express app
├── container.js         creates every model, service and controller and wires them together
├── routes/index.js      URL → controller method
├── controllers/         read the request, call a service or model, send JSON
│   ├── AuthController         POST /auth/register, /auth/login, /auth/logout, GET /auth/me
│   ├── WalletController       GET /state, /health
│   ├── ScanController         POST /scan, /scan/confirm, GET /catalog
│   ├── RewardController       GET /rewards, POST /redeem
│   ├── LeaderboardController  GET /leaderboard
│   ├── ContactController      POST /contact
│   └── ChatController         POST /chat
├── services/            business rules
│   ├── AuthService          sign up / in / out, scrypt passwords, sessions, too-many-attempts lock
│   ├── ScanService          identify item, ask the user when unsure, award points once per photo
│   ├── RewardService        redeem once, only with enough points
│   ├── WalletService        points + history + redeemed rewards
│   ├── LocalVisionService   offline scanner (MobileNet v2)          ┐ chosen by AI_MODE
│   ├── GeminiVisionService  online scanner (Gemini)                 ┘
│   ├── LlmAgentService      offline AI helper (Qwen3-VL 8B, llama.cpp) ┐ chosen by AI_MODE
│   ├── LocalAgentService    offline helper (built-in rules), also the fallback
│   ├── GeminiAgentService   online helper (Gemini + tools loop)     ┘
│   ├── AgentTools           the read-only lookups both helpers use
│   └── GeminiClient         the one class that calls the Gemini API
├── models/              database access, one class per table
│   ├── UserModel, SessionModel, CatalogModel, ScanModel, RewardModel, ContactModel, HelpArticleModel
├── config/              database.js (shared SQLite connection), constants.js
├── middleware/          auth.js (who is signed in, requireAuth), errorHandler.js
└── errors/AppError.js   errors whose message is safe to show users
```

Front end pages (`frontend/src/routes`): index, scan, dashboard, leaderboard, rewards, about, contact, login, register.
`components/RequireAuth.tsx` shows the sign-in prompt on pages that need an account.

### Design patterns used

| Pattern | Where |
|---|---|
| **MVC** | models/, controllers/, React pages as views |
| **Singleton** | `Database.getInstance()`: one shared database connection |
| **Dependency Injection** | `container.js` passes models into services and services into controllers; tests swap in a fake scanner |
| **Strategy** | `AI_MODE` picks `LocalVisionService` or `GeminiVisionService`, and `LocalAgentService` or `GeminiAgentService`; both pairs have the same methods |
| **Adapter** | `GeminiClient` wraps Google's API so the rest of the code doesn't depend on it |
| **Middleware chain** | `authenticate` → `requireAuth` → controller → `errorHandler` |
| **Observer** | `frontend/src/lib/store.ts`: every page subscribes to points changes |
| **Facade** | `frontend/src/lib/api.ts`: one object for all server calls |

## API

🔒 = needs a signed-in user (session cookie `ww_session`, HttpOnly).

| Method | Path | What it does |
|---|---|---|
| GET  | `/api/health` | Server up, AI mode |
| POST | `/api/auth/register` | `{ name, email, password, city? }` → creates account, signs in |
| POST | `/api/auth/login` | `{ email, password }` → signs in |
| POST | `/api/auth/logout` | Signs out |
| GET  | `/api/auth/me` | The signed-in user, or null |
| GET  | `/api/state` 🔒 | Your points, scan history, redeemed rewards |
| GET  | `/api/catalog` | Recyclable items and their points |
| POST | `/api/scan` 🔒 | `{ imageDataUrl }` → `awarded`, `already`, `choose` (pick from guesses) or `unrecognised` (pick from list) |
| POST | `/api/scan/confirm` 🔒 | `{ scanId, itemKey }` → awards the picked item |
| GET  | `/api/rewards` | Rewards store |
| POST | `/api/redeem` 🔒 | `{ rewardId }` → checks balance, deducts points, returns a code |
| GET  | `/api/leaderboard` | Everyone ranked by points (marks you if signed in) |
| POST | `/api/contact` | `{ name, email, subject?, message }` → saves message, returns ticket |
| POST | `/api/chat` | `{ messages: [{ role, text }] }` → helper's reply |

## AI helper (chat)

A chat button at the bottom-right of every page opens **WasteWise Helper**. It answers basic questions about
recyclable items, their points, rewards, scanning and the leaderboard.

- Offline (default): `backend/src/services/LocalAgentService.js` works out what is being asked (an item's points, rewards for N points, your balance or rank, a help topic) and answers from the database.
- Online (`AI_MODE=gemini`): `GeminiAgentService.js` lets a Gemini model choose the tools, at most 4 steps per question.
- Both only **read** the database (`catalog`, `rewards`, your points, `help_articles`) through `AgentTools.js`, so the helper can't change points or redeem anything.
- `help_articles` in `database/seed.sql` holds the FAQ answers it can quote. Add rows there to teach it more, then run `npm run reset-db`.
- `frontend/src/components/ChatWidget.tsx`: the chat window.

Try: "How many points is a glass bottle?", "What can I get for 150 points?", "Can I scan the same photo twice?"

## Database

Tables: `users`, `sessions`, `catalog`, `scans`, `rewards`, `redemptions`, `contact_messages`, `help_articles` (see `database/schema.sql`).
Passwords are stored only as scrypt hashes; sessions only as SHA-256 hashes of the token.
To start over with the original sample data (this deletes all accounts you created): `cd backend` then `npm run reset-db`.

## Bugs fixed from the Lovable version

1. **Re-scan always failed.** It sent a `blob:` browser URL to the server, which the server can't read. The photo is now kept as image data.
2. **Points could be farmed.** Re-scanning the same photo added points again. The server now hashes each photo and awards it once.
3. **Points lived in the browser.** Anyone could edit localStorage to get points, and redeeming didn't check the balance server-side. Points, scans and redemptions are now in the database, and the server checks everything.
4. **Double-click redeemed twice.** The redeem button now locks while it works, so one press redeems once. (A reward can be redeemed again later whenever there are enough points.)
5. **Hydration mismatch.** The old store read localStorage during server rendering, so the server and browser showed different points on first load.
6. **No real camera.** The About page promised camera capture but the app only had a file picker. The scanner now opens the live camera, with upload as a fallback.
7. **Large photos failed.** Full-size phone photos (5–10 MB as base64) were sent as-is. They are now shrunk to 1280 px JPEG first.
8. **Choosing the same file twice did nothing.** The file input is now cleared after each pick.
9. **Memory leak.** Every photo created a blob URL that was never released.
10. **Scan line didn't move.** The scanning animation moved 4 px instead of sweeping the image.
11. **"\n" shown literally** on the About page's Revenue and Partners cards.
12. **2L bottle split in two** on the Dashboard's "By Type" list ("Plastic Bottle (2L)" vs "Plastic Soda Bottle (2L)").
13. **Badges lost on redeem.** "100 / 500 points" badges used your current balance, so spending points removed them. They now use points earned.
14. **Contact form errors were swallowed.** A failed send now shows an error.
15. **Retries on errors that can't recover.** The AI call retried bad responses three times with delays. It now retries only rate limits and server errors.
16. **About page described a MobileNet/YOLO model** the app doesn't use. It now describes the real pipeline.
17. **Chat crashed on send in newer Chrome.** The auto-scroll returned a Promise to React as if it were a cleanup function.

## Images

The two homepage photos couldn't be exported from Lovable, so `frontend/src/assets` has matching SVG artwork.
To use the originals, download `hero-scan.jpg` and `bottles-collection.jpg` from the Lovable editor into `frontend/src/assets`
and change the two imports at the top of `frontend/src/routes/index.tsx`.
