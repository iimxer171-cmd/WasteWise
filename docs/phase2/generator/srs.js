// Builds WasteWise_SRS.docx — the Software Requirements Specification in the IEEE (Wiegers) template structure.
const fs = require("fs");
const path = require("path");
const L = require("./lib");
const { d, P, H1, H1keep, H2, H3, bullet, numbered, req, table, kvTable, figure, runs, GREEN } = L;
const { Document, Packer, Paragraph, TextRun, AlignmentType, TableOfContents, Header, Footer, PageNumber, BorderStyle, PageBreak } = d;

const IMG = path.join(__dirname, "img");
const DIAG = path.join(__dirname, "diag");
const img = (f) => path.join(IMG, f);
const dg = (f) => path.join(DIAG, f);
const OUT = process.argv[2];

let stepRef = 0;
const steps = (items) => {
  const ref = `steps${stepRef++}`;
  return items.map((t) => numbered(t, ref));
};


// ───────────────────────────── cover ─────────────────────────────
const cover = [
  new Paragraph({ spacing: { before: 1800 } }),
  new Paragraph({ style: "Title", children: [new TextRun("Software Requirements Specification")] }),
  new Paragraph({ style: "Title", children: [new TextRun({ text: "for", size: 40 })] }),
  new Paragraph({ style: "Title", children: [new TextRun("WasteWise")] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 600 }, children: [new TextRun({ text: "AI recycling-rewards website — Snap. Recycle. Earn.", font: "Arial", size: 28, color: "33473C" })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 80 }, children: [new TextRun({ text: "Version 2.1 — Phase 2 (final system)", font: "Arial", size: 26, bold: true })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 80 }, children: [new TextRun({ text: "Prepared by the WasteWise team", font: "Arial", size: 24 })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 200, after: 40 }, children: [new TextRun({ text: "Software Engineering project — Cairo, Egypt", font: "Arial", size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "11 December 2026", font: "Arial", size: 22 })] }),
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: "Table of Contents", font: "Arial", size: 28, bold: true, color: GREEN })] }),
  new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: "Revision History", font: "Arial", size: 28, bold: true, color: GREEN })] }),
  table(["Name", "Date", "Reason For Changes", "Version"], [
    ["WasteWise team", "Phase 1", "Initial proposal: recycling rewards with an AI scanner (prototype built in Lovable).", "1.0"],
    ["WasteWise team", "11 Dec 2026", "Updated to match the final system: own back end and database, accounts, trained offline scanner, offline AI helper (Qwen3), Help Center, support tickets, phone support. Added full UML models.", "2.0"],
    ["WasteWise team", "15 Dec 2026", "Added Appendix D: project management in Jira (epics, sprints, screenshots).", "2.1"],
  ], [1900, 1300, 5338, 1100]),
];

// ───────────────────────────── 1 Introduction ─────────────────────────────
const s1 = [
  H1("1. Introduction"),
  H2("1.1 Purpose"),
  P("This Software Requirements Specification (SRS) describes the functional and non-functional requirements of **WasteWise, release 2.0** — the complete system delivered for Phase 2 of the Software Engineering project. It covers the whole product: the website (front end), the server (back end), the database, the offline image-recognition scanner, the offline AI helper, the Help Center, support tickets and access from phones. Every requirement in this document is implemented in the delivered system."),
  H2("1.2 Document Conventions"),
  bullet("Functional requirements are numbered **FR-<feature>-<n>** (e.g. FR-SCN-3) and non-functional requirements **NFR-<n>**. Every requirement uses the word **shall** and is testable."),
  bullet("Each feature in Section 4 has a priority: **High** (the product is useless without it), **Medium** (important for the experience) or **Low** (nice to have). Requirements inherit their feature's priority unless stated otherwise."),
  bullet("Use cases are numbered **UC-nn** and match the use-case diagram (Figure 3). In the separate document *WasteWise Test Cases*, manual test cases are numbered **MT-nn** and automated tests **TC-nn**."),
  bullet("Diagrams follow UML 2.5 and were drawn with PlantUML from the final source code. Screenshots are taken from the running system. Text in `monospace` is a file, folder, API address or code name."),
  H2("1.3 Intended Audience and Reading Suggestions"),
  table(["Reader", "Most useful sections"], [
    ["Instructor / teaching assistant", "1 and 2 for the overview; 4 for the features and use cases; Appendix B for the UML models."],
    ["Developers", "3 (interfaces and API), 4 (requirements), 6 (database), Appendix B (architecture, class and sequence diagrams)."],
    ["Testers / QA", "4 and 5 — every requirement is testable; the test cases document traces each test back to a requirement."],
    ["Project managers", "1.4, 2.2, 2.5, Appendix C (open items) and Appendix D (Jira)."],
    ["End users", "2.2 and 3.1 (screens). The built-in Help Center explains the product in plain language."],
  ], [3000, 6638]),
  P("Read Sections 1 and 2 first for context; the other sections can be read in any order."),
  H2("1.4 Product Scope"),
  P("Recycling in Cairo is low partly because people get nothing back for sorting their waste and don't know what can be recycled. **WasteWise** is a recycling-rewards website: a person photographs a recyclable item (a plastic bottle, a can, paper, a glass bottle), an AI model recognises the material, the person confirms the exact item, and points are added to their account. Points climb a public leaderboard and are redeemed for rewards from partners such as a free coffee or a tree planted."),
  P("**Objectives:** encourage recycling with immediate, visible rewards; teach users which items are recyclable and how to prepare them; and run reliably at a venue with **no internet connection** — everything (the website, the database, both AI models) runs on one laptop, and phones can join over Wi-Fi."),
  P("**Out of scope:** payment, physical collection logistics, real partner integrations (reward codes are shown on screen), email (no internet), and the training of the AI model, which is a separate machine-learning pipeline whose output (the model files) is used by this system."),
  H2("1.5 References"),
  bullet("IEEE Std 830-1998, *Recommended Practice for Software Requirements Specifications*; K. Wiegers, *SRS template*."),
  bullet("*WasteWise Project Documentation* (docs/WasteWise_Project_Documentation.pdf) — how the system was built, with the training results."),
  bullet("*WasteWise Test Cases* (docs/phase2/WasteWise_Test_Cases.docx) — the test-case table for this release."),
  bullet("G. Thung, M. Yang, *Classification of Trash for Recyclability Status*, Stanford CS229, 2016 (TrashNet dataset, MIT licence)."),
  bullet("Qwen Team, *Qwen3* language models (Apache 2.0 licence); ggml-org, *llama.cpp* (MIT licence)."),
  bullet("Software Engineering Project Grading Rubric, Phase 2."),
  bullet("Source code repository (GitHub): https://github.com/iimxer171-cmd/WasteWise"),
  bullet("Jira project (Scrum): Waste Wise Gangsters, key KAN — see Appendix D."),
];

// ───────────────────────────── 2 Overall description ─────────────────────────────
const modules = [
  ["M1 Accounts", "Sign up, sign in/out, sessions, roles (user, staff), sign-in lockout.", "AuthController, AuthService, UserModel, SessionModel, auth middleware"],
  ["M2 Scanning", "Photo capture/upload, AI material recognition, item confirmation, awarding points once per photo, training data.", "ScanController, ScanService, LocalVisionService, CatalogModel, ScanModel, TrainingDataService"],
  ["M3 Rewards & Dashboard", "Rewards store, redeeming with codes, points balance, history, impact and achievements.", "RewardController, RewardService, WalletController, WalletService, RewardModel"],
  ["M4 Leaderboard", "Ranking of all recyclers by points.", "LeaderboardController, UserModel"],
  ["M5 Help Center & Support", "24 help articles with search; contact form creating tickets; instant answers; My tickets; staff Support inbox.", "HelpController, SupportController, SupportService, HelpArticleModel, TicketModel"],
  ["M6 AI Helper", "Chat assistant on every page answering from the database and the help articles; offline language model with a rule-based fallback.", "ChatController, LlmAgentService, LocalAgentService, AgentTools"],
  ["M7 Phone access", "Mobile layout, opening the laptop's site from phones over Wi-Fi with a QR code, home-screen icon.", "NetworkController, Layout (tab bar), phone page"],
];

const s2 = [
  H1("2. Overall Description"),
  H2("2.1 Product Perspective"),
  P("WasteWise is a new, self-contained product. It started as a visual prototype generated with the Lovable website builder (Phase 1), which stored points in the browser and depended on an online AI service. For Phase 2 it was rebuilt as a complete client–server system that runs on a single computer: a React single-page website, a Node.js/Express back end following the Model–View–Controller pattern, an SQLite database, an image classifier trained by the team (MobileNetV2, TensorFlow.js) and a local vision-language model (Qwen3-VL 8B through llama.cpp) for the AI helper and as the scanner's second opinion. Figure 1 shows the system's context and main parts; Figure 2 shows how it is deployed."),
  ...figure(dg("02-architecture.png"), "System architecture: layered client–server with MVC and a service layer.", { maxH: 760 }),
  ...figure(dg("03-deployment.png"), "Deployment: everything runs on the presentation laptop; phones are optional clients on the same Wi-Fi."),
  H2("2.2 Product Functions"),
  P("The system is divided into seven modules. Each is implemented and covered by automated and manual tests."),
  table(["Module", "Main functions", "Main classes"], modules, [2100, 4100, 3438]),
  P("The use-case diagram (Figure 3) shows who uses each function. Detailed use-case descriptions are in Section 4."),
  ...figure(dg("01-use-case.png"), "Use-case diagram.", { maxH: 800 }),
  H2("2.3 User Classes and Characteristics"),
  table(["User class", "Description", "Can do"], [
    ["Guest", "Anyone opening the site without signing in. No technical knowledge assumed; may use a phone.", "Browse Home, About, Leaderboard, Rewards; search the Help Center; ask the AI helper; send a support message; sign up / sign in."],
    ["Registered User (most important)", "A person with an account. Uses the site often, mostly to scan items. Sees only their own data.", "Everything a guest can, plus scan items, view the dashboard, redeem rewards, follow up their tickets."],
    ["Support Staff", "Team member with role `staff`. Answers questions. Not shown on the leaderboard.", "Everything a user can, plus the Support inbox: read all tickets, reply, close."],
    ["Scanner AI model (system actor)", "Trained MobileNetV2 material classifier running inside the back end.", "Recognises the material in a photo."],
    ["AI vision-language model (system actor)", "Qwen3-VL 8B running in llama-server on the same laptop.", "Writes the AI helper's answers from facts the back end supplies, and gives a second opinion on scan photos the trained model is unsure about."],
  ], [2300, 3900, 3438]),
  H2("2.4 Operating Environment"),
  bullet("**Server/laptop:** Windows 10 or 11, 64-bit (Intel/AMD). 16 GB RAM recommended; an NVIDIA/AMD/Intel graphics card with about 6 GB of memory makes the AI helper fast but is optional (it falls back to the processor). About 8 GB of free disk space."),
  bullet("**Bundled runtime:** Node.js 26 (in `runtime/node`), llama.cpp server (Vulkan build, `runtime/llama`), the Qwen3-VL 8B model and its vision part (`runtime/llm-model-vl`; the earlier text-only Qwen3 8B in `runtime/llm-model` is kept as a backup). Nothing has to be installed."),
  bullet("**Clients:** any modern browser — Edge, Chrome, Firefox on the laptop; Chrome (Android) or Safari (iPhone) on phones connected to the same Wi-Fi."),
  bullet("**Network:** none required. A local Wi-Fi network (for example a phone hotspot, no mobile data needed) is only needed for phones."),
  H2("2.5 Design and Implementation Constraints"),
  bullet("**Offline:** the venue has no internet, so no part of the running system may depend on online services, CDNs, web fonts or e-mail."),
  bullet("**Single folder, no installation:** the whole system must be copied as one folder and started by double-clicking `start.bat`."),
  bullet("**Architecture:** the course requires the Model–View–Controller pattern; the back end is organised as controllers, services and models, and the React pages are the views (Appendix B.4)."),
  bullet("**Technology:** JavaScript/TypeScript (React 19, Express 5), SQLite through Node's built-in driver, TensorFlow.js for the scanner, llama.cpp for the language model. Training uses Python 3.12 and TensorFlow 2.19 on the development computer only."),
  bullet("**User-interface framework:** the interface is built with **Tailwind CSS** (a utility-first CSS framework with a responsive grid) instead of Bootstrap; it fills the same role — responsive layout, consistent components — and was already used by the Phase 1 prototype, so the design could be kept."),
  bullet("**Hardware limits:** the language model must fit in about 6 GB of graphics memory (Qwen3-VL 8B, 4-bit, 4.7 GB plus its 0.7 GB vision part; llama.cpp keeps on the graphics card what fits and runs the rest on the processor); larger models were rejected for this reason."),
  bullet("**Privacy:** no personal data may leave the laptop; passwords may never be stored in readable form."),
  H2("2.6 User Documentation"),
  bullet("**Help Center** inside the website: 24 articles in 6 topics, searchable, with the AI helper answering from them."),
  bullet("**START HERE.txt** — one-page instructions to start the system, sign in, use phones and fix common problems."),
  bullet("**README.md** and **ml/README.md** — technical guides for running, testing and retraining."),
  bullet("**WasteWise Project Documentation (PDF)** — 38 pages describing how the system was built, tested and trained."),
  H2("2.7 Assumptions and Dependencies"),
  bullet("The presentation laptop meets 2.4; if it has no suitable graphics card, AI answers take 6–12 seconds instead of 1–2."),
  bullet("Users have a camera (laptop webcam or phone) or existing photos to upload."),
  bullet("For phones: a Wi-Fi network both devices can join, and permission in the Windows firewall for Node.js."),
  bullet("Reward partners (GreenBean Café, Cineplex, …) are sample partners; codes are shown on screen, not sent."),
  bullet("Third-party components and licences: TrashNet (MIT), reviewed Wikimedia Commons photos (CC licences), Qwen3 (Apache 2.0), llama.cpp (MIT), React, Express, Tailwind, TensorFlow.js (MIT/Apache)."),
];

// ───────────────────────────── 3 External interfaces ─────────────────────────────
const screens = [
  ["shot-home.jpg", "Home page — what WasteWise is, with Start Scanning."],
  ["shot-login.jpg", "Sign in."],
  ["shot-register.jpg", "Create an account."],
  ["shot-scan.jpg", "Scan — the AI recognised metal and asks which item it is."],
  ["shot-dashboard.jpg", "Dashboard — points, items recycled, energy saved, rank, history and achievements."],
  ["shot-rewards.jpg", "Rewards store."],
  ["shot-leaderboard.jpg", "Leaderboard with the top-3 podium."],
  ["shot-about.jpg", "About — how the AI works."],
  ["shot-help.jpg", "Help Center (Contact page) — search, AI answer with its source article."],
  ["shot-article.jpg", "A help article with related articles and \"Need more help?\"."],
  ["shot-chat.jpg", "AI helper chat answering in English and Arabic."],
  ["shot-tickets.jpg", "My tickets."],
  ["shot-ticket.jpg", "A ticket conversation: question, instant answer, staff reply."],
  ["shot-support.jpg", "Support inbox (staff account)."],
  ["shot-phone-qr.jpg", "Open on a phone — QR code for phones on the same Wi-Fi."],
];

const api = [
  ["GET", "/api/health", "—", "Server status, AI mode, scanner model"],
  ["GET", "/api/network", "—", "Whether phones may connect; the laptop's Wi-Fi addresses"],
  ["POST", "/api/auth/register", "—", "Create an account; sets the session cookie"],
  ["POST", "/api/auth/login", "—", "Sign in; sets the session cookie"],
  ["POST", "/api/auth/logout", "—", "Sign out; deletes the session"],
  ["GET", "/api/auth/me", "—", "The signed-in user or null"],
  ["GET", "/api/state", "User", "Points, scan history, redeemed rewards"],
  ["GET", "/api/catalog", "—", "The 12 recyclable items and their points"],
  ["POST", "/api/scan", "User", "Scan a photo → choices / awarded / already counted"],
  ["POST", "/api/scan/confirm", "User", "Confirm the item for a scan → points awarded"],
  ["GET", "/api/rewards", "—", "The rewards"],
  ["POST", "/api/redeem", "User", "Redeem a reward → code"],
  ["GET", "/api/redemptions", "User", "My rewards: every redemption with its code"],
  ["GET", "/api/leaderboard", "—", "Ranking (marks the caller's row)"],
  ["POST", "/api/contact", "—", "Send a support message → ticket + instant answer"],
  ["GET", "/api/tickets", "User", "My tickets with unread counts"],
  ["GET", "/api/tickets/unread", "User", "Number of unread replies (badge)"],
  ["GET", "/api/tickets/:ticketId", "User/Staff", "One ticket's conversation"],
  ["POST", "/api/tickets/:ticketId/replies", "User/Staff", "Reply in a ticket"],
  ["POST", "/api/tickets/:ticketId/close", "User/Staff", "Close a ticket"],
  ["GET", "/api/support/tickets", "Staff", "All tickets with status counts"],
  ["GET", "/api/help", "—", "Help Center topics and article list"],
  ["GET", "/api/help/:slug", "—", "One article with related articles"],
  ["POST", "/api/chat", "—", "Ask the AI helper → reply + source articles"],
];

const s3 = [
  H1("3. External Interface Requirements"),
  H2("3.1 User Interfaces"),
  P("The website is a single-page application with a consistent design across all pages: a dark green theme, three bundled typefaces (Bricolage Grotesque for headings, Manrope for text, Instrument Serif italic for accent words — none downloaded), rounded \"glass\" cards that lift on hover, gentle fade-in animations and green accent buttons. Every page has the same header (logo, navigation in one rounded bar, points balance, account) and footer, and the AI helper bubble in the bottom-right corner. Errors are shown as short messages next to the action that failed; successful actions show a brief notification."),
  bullet("**Laptops (1,280 px and wider):** full navigation in the header."),
  bullet("**Tablets (768–1,279 px):** navigation as a row of links under the header."),
  bullet("**Phones (under 768 px):** an app-style bottom tab bar — Home, Rewards, a raised Scan button, Dashboard and More — and full-width layouts. Every page was checked at 375 px: nothing is wider than the screen."),
  P("The screens for every function follow (front-end design). The two phone screenshots at the end show the mobile layout."),
  ...screens.flatMap(([f, c]) => figure(img(f), c, { maxH: 380 })),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [] }),
  table(null, [[
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new d.ImageRun({ type: "jpg", data: fs.readFileSync(img("shot-mobile-dashboard.jpg")), transformation: { width: 190, height: 411 } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new d.ImageRun({ type: "jpg", data: fs.readFileSync(img("shot-mobile-chat.jpg")), transformation: { width: 190, height: 411 } })] }),
  ]], [4819, 4819]),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: "Phone layout: Dashboard with the bottom tab bar (left) and the AI helper (right).", italics: true, size: 20 })] }),

  H2("3.2 Hardware Interfaces"),
  bullet("**Camera:** on the laptop (or any page opened from `localhost`/https) the live camera is used through the browser's `getUserMedia` interface, rear camera preferred. On phones opening the site over plain Wi-Fi, where browsers block the live camera, \"Use camera\" opens the phone's own camera app (`<input type=\"file\" capture=\"environment\">`). Photos are reduced to at most 1,280 px on the long side (about 200 KB JPEG) before upload."),
  bullet("**Graphics card:** the language model uses the graphics card through the Vulkan driver (any NVIDIA, AMD or Intel GPU) and automatically fits as much of the model as the card's memory allows; without a usable GPU it runs on the processor."),
  bullet("**Storage:** the database is one file, `database/wastewise.db`; confirmed scan photos are saved as JPEG files for retraining."),
  H2("3.3 Software Interfaces"),
  table(["Component", "Version", "Used for"], [
    ["Node.js", "26 (bundled)", "Runs the back end"],
    ["Express", "5", "HTTP server, routing, middleware"],
    ["SQLite (node:sqlite)", "built into Node", "Database (WAL mode, foreign keys, transactions)"],
    ["TensorFlow.js + WebAssembly backend", "4.x", "Runs the trained scanner model"],
    ["Trained material model", "2026-12-12, test accuracy 86.4%; 94.6% together with Qwen3-VL (277 unseen photos)", "MobileNetV2 transfer learning on 2,899 photos (TrashNet + reviewed brand photos, including brands popular in Egypt)"],
    ["llama.cpp llama-server", "b13132, Vulkan build", "Runs the language model; OpenAI-compatible HTTP API on 127.0.0.1:8081"],
    ["Qwen3-VL 8B Instruct", "Q4_K_M (4.7 GB) + vision part Q8_0 (0.7 GB)", "AI helper's language model and the scanner's second opinion"],
    ["React / TanStack Router / Tailwind CSS / Vite", "19 / 1.x / 4 / 7", "Website (views), routing, styling, build"],
    ["qrcode-generator", "1.4.4", "QR code on the \"Open on a phone\" page"],
    ["Python / TensorFlow (development only)", "3.12 / 2.19", "Training and evaluating the scanner model"],
  ], [3200, 2400, 4038]),
  H2("3.4 Communications Interfaces"),
  bullet("Browser ↔ back end: HTTP/1.1 with JSON bodies on one address (default `http://localhost:4000`). The website and the API are served by the same server, so there are no cross-origin requests."),
  bullet("Sessions: an `HttpOnly`, `SameSite=Lax` cookie named `ww_session` holding a random token valid for 7 days."),
  bullet("By default the server listens on `127.0.0.1` (this computer only). `start-for-phones.bat` makes it listen on the local network (`0.0.0.0`) so phones on the same Wi-Fi can connect."),
  bullet("Back end ↔ language model: HTTP JSON to `127.0.0.1:8081` (never reachable from other devices)."),
  bullet("No e-mail, no internet. Support replies and reward codes are delivered inside the website."),
  P("The REST API (all under `/api`):"),
  table(["Method", "Path", "Access", "Purpose"], api, [900, 3300, 1300, 4138]),
];

// ───────────────────────────── 4 System features ─────────────────────────────
function useCase(u) {
  return [
    H3(`${u.id}  ${u.name}`),
    kvTable([
      ["Use case", `${u.id} — ${u.name}`],
      ["Actors", u.actors],
      ["Description", u.desc],
      ["Preconditions", u.pre],
      ["Trigger", u.trigger],
      ["Main flow", u.flow.map((s, i) => `${i + 1}. ${s}`).map((t) => new Paragraph({ children: runs(t, { size: 20 }), spacing: { after: 30 } }))],
      ["Alternative flows / exceptions", u.alt.map((t) => new Paragraph({ children: runs(t, { size: 20 }), spacing: { after: 30 } }))],
      ["Postconditions", u.post],
      ["Requirements", u.reqs],
      ["Priority", u.prio],
    ]),
    new Paragraph({ spacing: { after: 160 } }),
  ];
}

function feature(no, title, prio, desc, stimulus, reqs, ucs) {
  return [
    H2(`4.${no} ${title}`),
    H3(`4.${no}.1 Description and Priority`),
    P(desc),
    P(`**Priority: ${prio}.**`),
    H3(`4.${no}.2 Stimulus/Response Sequences`),
    table(["User action (stimulus)", "System response"], stimulus, [4200, 5438]),
    H3(`4.${no}.3 Functional Requirements`),
    ...reqs.map(([id, t]) => req(id, t)),
    ...(ucs.length ? [H3(`4.${no}.4 Use-Case Descriptions`), ...ucs.flatMap(useCase)] : []),
  ];
}

const s4 = [
  H1("4. System Features"),
  P("Requirements are organised by the seven modules of Section 2.2. Each feature lists its stimulus/response sequences, its numbered functional requirements and the detailed descriptions of its use cases (UC-01 to UC-12, see Figure 3)."),

  ...feature(1, "Accounts and Sessions (M1)", "High",
    "People create an account so their points, scans and rewards are saved. Guests can still look around. Support staff have a separate role.",
    [["Guest opens a page that needs an account (Scan, Dashboard)", "Shows a sign-in prompt; after signing in returns to that page"],
     ["Guest submits the sign-up form", "Validates, creates the account, signs the person in"],
     ["User submits email and password", "Signs in, or shows \"Wrong email or password\""],
     ["User presses Sign out", "Ends the session and returns to Home"]],
    [["FR-ACC-1", "The system shall let a guest create an account with a name (2–50 characters), a valid e-mail address not already used, a password of 8–128 characters and a city (default \"Cairo, Egypt\")."],
     ["FR-ACC-2", "The system shall store passwords only as salted scrypt hashes."],
     ["FR-ACC-3", "The system shall sign a user in with e-mail and password and keep them signed in for 7 days with a random session token, storing only the token's SHA-256 hash."],
     ["FR-ACC-4", "The system shall refuse sign-in for an e-mail address for 15 minutes after 10 wrong passwords within 15 minutes."],
     ["FR-ACC-5", "The system shall end the session when the user signs out."],
     ["FR-ACC-6", "The system shall let guests view Home, About, Leaderboard, Rewards and the Help Center, ask the AI helper and send support messages, and shall show a sign-in prompt on pages that need an account, returning to the page after sign-in."],
     ["FR-ACC-7", "The system shall support two roles, user and staff; only staff shall open the Support inbox."]],
    [{ id: "UC-01", name: "Sign up", actors: "Guest", desc: "A visitor creates an account to start earning points.", pre: "Not signed in.", trigger: "Guest presses Sign in → Create an account.",
       flow: ["Guest enters name, e-mail, city and password (twice).", "System validates the fields and checks the e-mail is not used.", "System stores the account with a hashed password and 0 points.", "System starts a session and sets the cookie.", "System returns the guest to the page they came from, now signed in."],
       alt: ["2a. A field is invalid → the form shows what to fix.", "2b. E-mail already used → \"An account with this email already exists. Sign in instead.\""],
       post: "Account exists; user is signed in.", reqs: "FR-ACC-1, 2, 3", prio: "High" },
     { id: "UC-02", name: "Sign in / sign out", actors: "Registered User, Support Staff", desc: "A person with an account signs in to use their points, or signs out.", pre: "Account exists.", trigger: "User presses Sign in.",
       flow: ["User enters e-mail and password.", "System checks the attempt limit for that e-mail.", "System verifies the password against the stored hash.", "System creates a 7-day session and sets the cookie.", "The header shows the user's name and points."],
       alt: ["3a. Wrong e-mail or password → error; the attempt is counted.", "2a. 10 wrong attempts in 15 minutes → \"Wait 15 minutes and try again\".", "Sign out: user presses Sign out → session deleted, cookie cleared."],
       post: "User is signed in (or out).", reqs: "FR-ACC-3, 4, 5", prio: "High" }]),

  ...feature(2, "Scanning Items (M2)", "High",
    "The core function: a user photographs a recyclable item, the trained AI model recognises the material, the user confirms the exact item, and its points are added. The material model never awards points by itself, because a photo cannot show an item's size and some materials look alike (clear plastic vs glass).",
    [["User captures or uploads a photo", "Recognises the material and lists likely items, most likely first"],
     ["User taps an item", "Saves the scan, adds the points, shows an animation and the new balance"],
     ["User uploads the same photo again", "Shows the earlier result with 0 new points"],
     ["User taps an item more than 10 minutes later", "\"This scan has expired. Please scan the item again.\""]],
    [["FR-SCN-1", "The system shall accept a photo from the live camera (on the laptop or any secure address), from the phone's camera app (phones over Wi-Fi) or as an uploaded image file."],
     ["FR-SCN-2", "The system shall reduce photos to at most 1,280 pixels on the long side before sending them."],
     ["FR-SCN-3", "The system shall award points for a given photo only once per user, identified by the photo's SHA-256 hash; a repeated photo shall show the earlier result with 0 points."],
     ["FR-SCN-4", "The system shall recognise the material (cardboard, glass, metal, paper, plastic, not recyclable) with the trained model, padding the photo to a square instead of stretching it, so the photo's size or shape doesn't decide the answer."],
     ["FR-SCN-5", "The system shall not award points without the user's confirmation: it shall list the likely catalog items (most likely first, including the look-alike material) and, when the photo is mostly \"not recyclable\", offer the full list of 12 items."],
     ["FR-SCN-6", "The system shall accept a confirmation only for an item it offered, from the same user, within 10 minutes of the scan."],
     ["FR-SCN-7", "The system shall record the scan (item, points, confidence, method ai/confirmed/manual) and add the points in a single database transaction."],
     ["FR-SCN-8", "The system shall show the item's typical length and volume from the catalog, labelled as typical values (not measured)."],
     ["FR-SCN-9", "The system shall save each confirmed photo, labelled with the item the user picked, as training data for the next version of the model."],
     ["FR-SCN-10", "When the trained model is less than 99% sure, the system shall ask the local vision-language model (Qwen3-VL 8B) for the material of the photo (shrunk to at most 512 px) and list that material's items first, keeping the trained model's likely materials and look-alikes as further choices; if the vision model is unavailable, fails or takes over 30 seconds, it shall use the trained model's answer alone."]],
    [{ id: "UC-03", name: "Scan an item", actors: "Registered User (primary); Scanner AI model (secondary)", desc: "The user earns points for one recyclable item.", pre: "User is signed in and on the Scan page.", trigger: "User presses Use camera or Upload photo.",
       flow: ["User takes or uploads a photo of one item.", "System shrinks the photo and sends it to the server.", "System checks that this photo hasn't earned points before.", "Scanner AI model recognises the material.", "System shows the likely items, most likely first.", "User taps the item they actually have (include: Confirm the item).", "System saves the scan and adds the points in one transaction.", "System shows the points animation, the new balance and the updated history."],
       alt: ["3a. Photo already scanned → earlier result shown, 0 points; use case ends.", "4a. Mostly \"not recyclable\" → the full item list is shown (extend: Pick from the full list).", "6a. More than 10 minutes pass → \"This scan has expired\"; user scans again.", "1a. Phone over Wi-Fi → \"Use camera\" opens the phone's camera app instead of the live view."],
       post: "Scan recorded, points added, photo saved as training data.", reqs: "FR-SCN-1 … 9", prio: "High" }]),

  ...feature(3, "Rewards and Dashboard (M3)", "High",
    "Users see their progress and spend their points on rewards from partners.",
    [["User opens Rewards", "Lists rewards; affordable ones have a Redeem button"],
     ["User presses Redeem", "Deducts the cost, shows a reward code"],
     ["User opens Dashboard", "Shows points, items recycled, energy saved, rank, history, impact and achievements"]],
    [["FR-RWD-1", "The system shall list the six rewards with partner and cost (50–250 points)."],
     ["FR-RWD-2", "The system shall let a signed-in user redeem a reward whenever they have enough points — including a reward they redeemed before — deducting the cost and recording the redemption in one transaction."],
     ["FR-RWD-3", "The system shall give each redemption a code of the form WW-XXXXXX and a ticket number, and show them on screen."],
          ["FR-RWD-4", "The dashboard shall show the points balance, the number of items recycled, the estimated energy saved, the user's rank, the scan history (item, size, confidence, date, points) and five achievements (First Snap, Eco Starter, Recycler, Eco Veteran, Planet Saver)."],
     ["FR-RWD-5", "The header shall show the signed-in user's points balance on every page and screen size."],
     ["FR-RWD-6", "The system shall estimate the energy saved, the water saved (paper only) and the weight kept out of landfill as each item's typical weight × published savings per kilogram of its material, show everyday comparisons (10 W LED hours, shower minutes, plastic bottles) and explain the method in a help article."],
     ["FR-RWD-7", "The system shall show a signed-in user a My rewards page listing every redemption, newest first, with the reward, partner, date, points spent, ticket number and code (copyable), and the totals redeemed and spent."]],
    [{ id: "UC-04", name: "View dashboard", actors: "Registered User", desc: "The user reviews their recycling and impact.", pre: "Signed in.", trigger: "User opens Dashboard.",
       flow: ["System loads the user's points, history and redeemed rewards.", "System calculates impact estimates and achievements.", "System shows the four statistics, the history and the badges."],
       alt: ["Not signed in → sign-in prompt (FR-ACC-6)."], post: "None (read only).", reqs: "FR-RWD-4", prio: "Medium" },
     { id: "UC-05", name: "Redeem a reward", actors: "Registered User", desc: "The user spends points on a partner reward.", pre: "Signed in with enough points.", trigger: "User presses Redeem on a reward.",
       flow: ["System checks the reward exists.", "System checks the user has enough points.", "System deducts the cost and records the redemption with a code (one transaction).", "System shows the code and the remaining points."],
       alt: ["2a. Redeemed before → allowed; the card shows \"Redeemed ×N\" and the button reads \"Redeem again\".", "2b. Not enough points → \"Not enough points for this reward\"; the card already shows \"Need N more\" instead of a button.", "Double-click → the button locks; the database refuses a second redemption."],
       post: "Points reduced; redemption stored and listed under My rewards; rank may change.", reqs: "FR-RWD-1, 2, 3, 7", prio: "High" }]),

  ...feature(4, "Leaderboard (M4)", "Medium",
    "A public ranking that motivates people to recycle more.",
    [["Anyone opens Leaderboard", "Shows the podium (top 3) and the full ranking; the signed-in user's row is highlighted"]],
    [["FR-LDB-1", "The system shall rank all accounts with the role user by their current points balance, highest first, showing name, city and points."],
     ["FR-LDB-2", "The system shall show the top three on a podium and highlight the signed-in user's own row."],
     ["FR-LDB-3", "The system shall not show support staff on the leaderboard."]],
    [{ id: "UC-06", name: "View leaderboard", actors: "Guest, Registered User", desc: "See who recycles most.", pre: "None.", trigger: "Open Leaderboard.",
       flow: ["System ranks users by points.", "System shows the podium and the list, marking the caller's own row if signed in."],
       alt: ["Guest → no row is highlighted."], post: "None (read only).", reqs: "FR-LDB-1, 2, 3", prio: "Medium" }]),

  ...feature(5, "Help Center and Support Tickets (M5)", "High",
    "The Contact page is a help center: people find answers in 24 articles, ask the AI, and if they still need help they send a message that becomes a support ticket answered inside the website (there is no e-mail offline).",
    [["User types in the search box", "Matching articles appear instantly"],
     ["User presses Enter in the search box", "The AI answers from the articles and links the article it used"],
     ["User opens an article", "Shows the article, related articles, \"Ask the AI helper\" and \"Contact us\""],
     ["User sends the message form", "Creates a ticket and shows an instant answer"],
     ["Staff replies to a ticket", "The sender sees a number badge; the conversation shows the reply"]],
    [["FR-HLP-1", "The system shall provide 24 help articles in 6 topics (Getting started, Scanning items, Points & rewards, Your account, Recycling tips, Tickets & support), with topic tabs, top articles and an article page with related articles."],
     ["FR-HLP-2", "The system shall show matching articles while the user types a search, weighting title words most."],
     ["FR-HLP-3", "The system shall let the user ask the AI helper from the search box and show the answer with a link to its source article."],
     ["FR-HLP-4", "The system shall turn a message (name, valid e-mail, message of up to 2,000 characters, optional subject) from a guest or user into a ticket numbered WW-TKT-nnnnnn with the status open."],
     ["FR-HLP-5", "The system shall reply to every new ticket instantly: with the summary of, and a link to, the help article that clearly matches, or else with an acknowledgement."],
     ["FR-HLP-6", "The system shall suggest up to three articles while the user types the message."],
     ["FR-HLP-7", "The system shall show a signed-in user their tickets (including tickets sent earlier as a guest with the same e-mail), the number of unread replies as a badge (checked every 60 seconds and on every page change), and let them reply or close a ticket."],
     ["FR-HLP-8", "The system shall give staff a Support inbox listing all tickets with filters and counts by status; a staff reply shall set the status to answered and a sender reply to open."],
     ["FR-HLP-9", "The system shall refuse replies to closed tickets and shall show a ticket only to its sender or to staff."]],
    [{ id: "UC-07", name: "Search the Help Center and read an article", actors: "Guest, Registered User", desc: "Find an answer without contacting anyone.", pre: "None.", trigger: "Open Contact (Help Center).",
       flow: ["User types words in the search box.", "System lists matching articles as the user types.", "User opens an article.", "System shows the article and related articles."],
       alt: ["1a. User browses by topic instead.", "2a. User presses Enter → UC-08 (the AI answers from the articles)."], post: "None.", reqs: "FR-HLP-1, 2, 3", prio: "Medium" },
     { id: "UC-09", name: "Send a support message", actors: "Guest, Registered User", desc: "Ask the WasteWise team for help.", pre: "None (name and e-mail are pre-filled when signed in).", trigger: "User fills in \"Send a message\".",
       flow: ["User types the subject and message; the system suggests matching articles.", "User presses Send message.", "System validates and creates the ticket.", "System adds an instant answer (matching article or acknowledgement).", "System shows the ticket number and the instant answer."],
       alt: ["3a. Missing name or message, or invalid e-mail → error, nothing sent.", "5a. Guest → told to sign in or create an account with the same e-mail to see replies."],
       post: "Ticket open with one automatic reply.", reqs: "FR-HLP-4, 5, 6", prio: "High" },
     { id: "UC-10", name: "Follow up a ticket", actors: "Registered User", desc: "Read the team's reply and continue or close the conversation.", pre: "Signed in; has a ticket.", trigger: "Number badge on the message icon, or My tickets.",
       flow: ["User opens My tickets.", "System lists tickets with status and unread counts.", "User opens a ticket; system marks replies as read.", "User replies, or closes the ticket."],
       alt: ["4a. Ticket closed → replying is refused."], post: "Reply saved (status open) or ticket closed.", reqs: "FR-HLP-7, 9", prio: "Medium" },
     { id: "UC-11", name: "Answer tickets", actors: "Support Staff", desc: "Staff answer users' questions.", pre: "Signed in as staff.", trigger: "Open the Support inbox (headset icon).",
       flow: ["System lists all tickets with counts by status.", "Staff filters and opens a ticket.", "Staff writes a reply.", "System saves it, sets the status to answered and marks it unread for the sender."],
       alt: ["Staff closes a ticket instead.", "A non-staff user opening the inbox → 403 refused."], post: "Sender is notified on the site.", reqs: "FR-HLP-8, 9, FR-ACC-7", prio: "High" }]),

  ...feature(6, "AI Helper (M6)", "Medium",
    "A chat assistant on every page that answers questions about recycling and WasteWise in English or Arabic. It runs completely on the laptop: a language model writes the answers, but every fact comes from the database and the help articles, so it cannot invent points or change anything.",
    [["User asks a question in the chat bubble", "Answers in 1–2 seconds (with a graphics card) with a link to the source article"],
     ["User asks for points to be added", "Explains it can't change points; points come from scanning"],
     ["User asks something unrelated (e.g. general knowledge)", "Says it only helps with WasteWise and recycling"]],
    [["FR-AI-1", "The system shall offer the AI helper on every page to guests and users, in English and Arabic."],
     ["FR-AI-2", "The system shall answer with the local language model (Qwen3-VL 8B), giving it, for every question, the live facts from the database: the items and points, the rewards, the list of help articles, the full text of the three best-matching articles and — for a signed-in user — their points, items recycled and rank."],
     ["FR-AI-3", "The back end, not the model, shall calculate the rewards the user can afford and the points still needed for the next reward."],
     ["FR-AI-4", "The system shall show the help article an answer came from as a link, keeping the model's citation only if the article search also found it or its title fits the question."],
     ["FR-AI-5", "The AI helper shall not be able to change any data, and shall decline requests to change points and questions unrelated to WasteWise or recycling."],
     ["FR-AI-6", "If the language model is not running or fails, the system shall answer with the rule-based helper and not wait on the model again for 30 seconds."],
     ["FR-AI-7", "The system shall start the language model with the website, warm it up so the first answer is fast, and stop it when the website stops."]],
    [{ id: "UC-08", name: "Ask the AI helper", actors: "Guest, Registered User (primary); AI language model (secondary)", desc: "Get a quick answer in plain language.", pre: "None.", trigger: "User types in the chat bubble or presses Enter in the Help Center search.",
       flow: ["System finds the help articles that best match the question.", "System gathers the live facts (items, rewards, the user's points and rank).", "AI language model writes a short answer from those facts and names its source article.", "System checks the citation and removes it from the text.", "System shows the answer with a link to the article."],
       alt: ["3a. Model not running → the rule-based helper answers (FR-AI-6).", "3b. Off-topic or \"add points\" → polite refusal.", "Question in Arabic → answer in Arabic."], post: "None (no data changes).", reqs: "FR-AI-1 … 7", prio: "Medium" }]),

  ...feature(7, "Phone Access (M7)", "Low",
    "The site works on phones: an app-like layout, and phones can open the site that runs on the laptop over Wi-Fi, without internet.",
    [["Operator double-clicks start-for-phones.bat", "Server listens on the network; browser opens the \"Open on a phone\" page with a QR code"],
     ["Phone user scans the QR code", "The site opens on the phone with the bottom tab bar"]],
    [["FR-MOB-1", "The system shall provide a phone layout (under 768 px) with a bottom tab bar (Home, Rewards, Scan, Dashboard, More) and no horizontal scrolling."],
     ["FR-MOB-2", "The system shall show, on the \"Open on a phone\" page, a QR code and the address of the laptop on the local network when phone access is on, and instructions to turn it on when it is off."],
     ["FR-MOB-3", "Phone access shall be off by default (server reachable only from the laptop) and turned on only by `start-for-phones.bat`."],
     ["FR-MOB-4", "The system shall provide a web-app manifest and icons so a phone can add WasteWise to its home screen."]],
    [{ id: "UC-12", name: "Open on a phone", actors: "Guest, Registered User", desc: "Use WasteWise from a phone at the venue.", pre: "Laptop and phone on the same Wi-Fi; started with start-for-phones.bat; firewall allows Node.js.", trigger: "Operator shows the QR page.",
       flow: ["System shows the QR code with the laptop's address.", "User scans it with the phone camera.", "The phone opens WasteWise; the user signs in and scans with the phone's camera app."],
       alt: ["1a. Phone access off → page explains how to turn it on.", "2a. Several networks → user picks another address on the page."], post: "Phone uses the same accounts, points and AI as the laptop.", reqs: "FR-MOB-1 … 4", prio: "Low" }]),
];

// ───────────────────────────── 5 Non-functional ─────────────────────────────
const s5 = [
  H1("5. Other Nonfunctional Requirements"),
  H2("5.1 Performance Requirements"),
  req("NFR-1", "Classifying a photo shall take under 1 second on the laptop's processor (measured: about 0.1–0.2 s)."),
  req("NFR-2", "The AI helper shall answer within 3 seconds when the model runs on a graphics card (measured: 0.5–2 s) and within 15 seconds on the processor alone (measured: 6–12 s)."),
  req("NFR-3", "The website shall be ready within 15 seconds of double-clicking start.bat, including loading both AI models (measured: about 6–9 s)."),
  req("NFR-4", "Pages shall open in under 1 second on the laptop; uploads shall be at most about 300 KB per photo (photos are reduced to 1,280 px)."),
  req("NFR-5", "The language model shall fit in 6 GB of graphics memory (measured: about 5.2 GB) and the system shall run on a laptop with 16 GB of RAM."),
  H2("5.2 Safety Requirements"),
  req("NFR-6", "Points shall never be awarded from the AI's guess alone; the user always confirms the item, which prevents confident wrong awards (e.g. a plastic bottle recognised as glass)."),
  req("NFR-7", "Every change involving points (scan, redemption) shall be one database transaction, so a failure never leaves points half-updated."),
  req("NFR-8", "The AI helper shall display \"AI answers can be wrong\" and link to the article it used, so users can check; the help articles shall warn that batteries and electronics must not go in normal bins."),
  H2("5.3 Security Requirements"),
  req("NFR-9", "Passwords shall be stored only as salted scrypt hashes and compared in constant time; session tokens shall be stored only as SHA-256 hashes."),
  req("NFR-10", "Session cookies shall be HttpOnly and SameSite=Lax; sign-in shall be limited to 10 wrong attempts per e-mail per 15 minutes."),
  req("NFR-11", "Every route that needs an account shall be protected (requireAuth); staff-only routes shall check the role (requireStaff); a ticket shall be visible only to its sender or staff (others get \"not found\")."),
  req("NFR-12", "All SQL shall use parameters (no string concatenation of user input); request sizes shall be limited (photo 12 MB, chat question 1,000 characters, message 2,000)."),
  req("NFR-13", "Responses shall include the headers X-Content-Type-Options: nosniff, X-Frame-Options: DENY and Referrer-Policy: same-origin."),
  req("NFR-14", "The server shall listen only on 127.0.0.1 unless phone access is turned on; the language model shall always listen only on 127.0.0.1. No data shall be sent to the internet (verified with all outside connections blocked: zero attempts)."),
  H2("5.4 Software Quality Attributes"),
  table(["Attribute", "Requirement"], [
    ["Availability (offline)", "NFR-15: All functions shall work with no internet connection."],
    ["Reliability", "NFR-16: If the language model fails, the rule-based helper answers; a photo can earn points only once even if uploaded twice at the same moment (unique database index)."],
    ["Usability", "NFR-17: A new user shall be able to scan their first item without instructions; errors shall say what to do next; the Help Center and AI helper shall answer common questions; Arabic questions shall be answered in Arabic."],
    ["Portability", "NFR-18: The system shall run from one copied folder on Windows 10/11 without installing anything, and in any modern browser on laptops and phones."],
    ["Maintainability", "NFR-19: The back end shall follow MVC with a service layer and dependency injection (container.js), so a part (e.g. the scanner) can be replaced without changing the others."],
    ["Testability", "NFR-20: The back end shall have automated tests for every module that use a temporary database (61 tests, all passing)."],
    ["Accessibility", "NFR-21: Buttons shall have accessible names; text direction shall follow the language (right-to-left for Arabic)."],
  ], [2400, 7238]),
  H2("5.5 Business Rules"),
  bullet("Each catalog item has a fixed number of points (3 for paper/cardboard up to 15 for a reusable metal bottle); metal earns about twice as much as plastic of a similar size."),
  bullet("Only the 12 catalog items earn points; one photo earns points once."),
  bullet("A reward can be redeemed again whenever the user has enough points; redeeming lowers the balance and therefore the rank."),
  bullet("Only signed-in users can scan and redeem; only staff can use the Support inbox; staff are not ranked."),
  bullet("A closed ticket cannot be replied to; a sender reply reopens an answered ticket."),
];

// ───────────────────────────── 6 Other requirements ─────────────────────────────
const tables = [
  ["users", "id PK; email UNIQUE; role CHECK user|staff; points CHECK ≥ 0", "Accounts and sample leaderboard players (no e-mail/password)."],
  ["sessions", "token_hash PK; user_id FK → users (CASCADE)", "Signed-in browsers; only the token's hash is stored."],
  ["catalog", "item_key PK; material, size CHECK; points > 0", "The 12 recyclable items and their points."],
  ["scans", "id PK; user_id FK; item_key FK; UNIQUE (user_id, image_hash)", "Every awarded scan; method ai/confirmed/manual."],
  ["rewards", "id PK; cost > 0", "The 6 rewards."],
  ["redemptions", "id PK; user_id FK; reward_id FK", "Every redemption with its code and ticket number (a reward can be redeemed more than once)."],
  ["contact_messages", "id PK; user_id FK nullable (SET NULL); status CHECK open|answered|closed", "Support tickets (guests have no user)."],
  ["ticket_replies", "id PK; ticket_ref FK (CASCADE); author_type CHECK staff|user|bot", "Messages in a ticket's conversation."],
  ["help_articles", "id PK; slug UNIQUE; category, position", "The 24 Help Center articles (title, summary, body)."],
];

const s6erd = [
  ...figure(dg("04-erd.png"), "Entity–relationship diagram (9 tables). Crow's feet mark the \"many\" side; the dashed line is optional (tickets from guests).", { maxW: 960, maxH: 600 }),
];
const s6 = [
  H1("6. Other Requirements"),
  H2("6.1 Database Requirements"),
  P("The data is stored in one SQLite file, `database/wastewise.db`, with foreign keys enforced, write-ahead logging and a schema version number (currently 5). An older database (version 2, 3 or 4) is upgraded in place in one transaction, keeping all accounts and scans. The figure below shows the updated entity–relationship diagram."),
  table(["Table", "Keys and constraints", "Purpose"], tables, [2000, 4200, 3438]),
  P("The entity–relationship diagram follows on the next page."),
];
const s6b = [
  H2("6.2 Legal and Licensing"),
  bullet("Training photos: TrashNet (MIT licence) and 308 reviewed Wikimedia Commons photos, each with its author and licence recorded in `ml/dataset/web/SOURCES.csv`."),
  bullet("Qwen3-VL 8B (Apache 2.0) and llama.cpp (MIT) may be redistributed with the project."),
  H2("6.3 Internationalisation"),
  P("The interface is in English. The AI helper answers in the user's language (English or Arabic), and Arabic text is shown right-to-left."),
];

// ───────────────────────────── Appendices ─────────────────────────────
const glossary = [
  ["AI helper", "The chat assistant on every page (module M6)."],
  ["API", "Application Programming Interface — here the HTTP addresses under /api used by the website."],
  ["Catalog item", "One of the 12 recyclable items that earn points."],
  ["GPU", "Graphics processing unit (graphics card); speeds up the language model."],
  ["Help article", "One of the 24 Help Center pages; the AI helper answers from them."],
  ["llama.cpp / llama-server", "Open-source program that runs language models on a normal computer."],
  ["LLM", "Large language model — here Qwen3-VL 8B, a vision-language model: it writes the AI helper's answers and also reads scan photos."],
  ["MobileNetV2", "A small image-recognition neural network; the scanner's model is built on it (transfer learning)."],
  ["MVC", "Model–View–Controller: an architecture that separates data (models), screens (views) and request handling (controllers)."],
  ["Offline", "Working without any internet connection."],
  ["Session", "The signed-in state of a browser, kept with a cookie."],
  ["SRS", "Software Requirements Specification (this document)."],
  ["SSD", "System Sequence Diagram: the messages between an actor and the system treated as a black box."],
  ["Ticket", "A support message and its conversation (module M5)."],
  ["TrashNet", "Public dataset of 2,527 photos of waste in six material classes."],
];

const appA = [H1("Appendix A: Glossary"), table(["Term", "Meaning"], glossary, [2600, 7038])];

const appB = [
  H1("Appendix B: Analysis Models"),
  P("All models were drawn from the final source code (PlantUML sources are in `docs/phase2/diagrams/source`). The use-case diagram is Figure 3 (Section 2.2); the ERD is in Section 6.1."),
  H2("B.1 System Architecture and Architectural Patterns"),
  P("WasteWise uses a **layered client–server architecture**: the browser (client) talks to one Node.js server over a REST/JSON API; inside the server, requests pass through layers — middleware → routes → controllers → services → models → database — and each layer only calls the one below it (Figure 1). The server applies **Model–View–Controller**: React pages are the views, Express controllers handle requests, and model classes own the database tables; a **service layer** between controllers and models holds the business rules (e.g. \"each photo earns points once\"). The deployment is a single-node (all-in-one) deployment (Figure 2)."),
  table(["Design pattern", "Where", "Why"], [
    ["Singleton", "Database.getInstance()", "One shared database connection for the whole server."],
    ["Strategy", "VisionService (LocalVisionService / GeminiVisionService), AgentService (LlmAgentService / LocalAgentService / GeminiAgentService)", "AI_MODE switches the scanner and helper without changing the controllers."],
    ["Adapter", "GeminiClient", "Wraps the Gemini web API in the same interface as the offline services (optional online mode)."],
    ["Facade", "frontend/src/lib/api.ts", "One simple object for every server call; pages never build HTTP requests themselves."],
    ["Observer", "frontend/src/lib/store.ts", "Pages subscribe to the points/user state and update when it changes."],
    ["Dependency Injection", "backend/src/container.js", "Builds every object once and passes in what it needs; tests pass fakes."],
    ["Chain of Responsibility", "Express middleware (security headers → authenticate → requireAuth/requireStaff → route → error handler)", "Each step handles or passes on the request."],
  ], [2000, 4300, 3338]),
  H2("B.2 Class Diagram (Domain, Updated)"),
  ...figure(dg("05-class-domain.png"), "Domain class diagram with attributes, operations and multiplicities.", { maxH: 700 }),
  H2("B.3 Implementation Class Diagram with MVC"),
  P("The implementation classes grouped by MVC layer. Interfaces marked «Strategy» are chosen by AI_MODE; container.js wires all objects together (dependency injection)."),
  ...figure(dg("06-class-mvc.png"), "Implementation class diagram: View, Controller, Service and Model layers.", { maxW: 660, maxH: 900 }),
  H2("B.4 Activity Diagrams"),
  ...figure(dg("07-act-scan.png"), "Activity diagram — scanning an item.", { maxH: 860 }),
  ...figure(dg("08-act-redeem.png"), "Activity diagram — redeeming a reward.", { maxH: 820 }),
  ...figure(dg("09-act-ticket.png"), "Activity diagram — support ticket from question to closing.", { maxH: 860 }),
  ...figure(dg("10-act-ai.png"), "Activity diagram — the AI helper answering a question.", { maxH: 700 }),
  H2("B.5 System Sequence Diagrams (SSDs)"),
  P("Each SSD treats WasteWise as one black box and shows the system operations an actor triggers."),
  ...figure(dg("11-ssd-scan.png"), "SSD-1 — Scan an item.", { maxW: 420 }),
  ...figure(dg("12-ssd-redeem.png"), "SSD-2 — Redeem a reward.", { maxW: 420 }),
  ...figure(dg("13-ssd-ticket.png"), "SSD-3 — Support ticket.", { maxW: 520 }),
  ...figure(dg("14-ssd-ai.png"), "SSD-4 — Ask the AI helper.", { maxW: 400 }),
  ...figure(dg("15-ssd-account.png"), "SSD-5 — Sign up, sign in, sign out.", { maxW: 380 }),
  H2("B.6 State Diagram"),
  ...figure(dg("23-state-ticket.png"), "States of a support ticket.", { maxH: 520 }),
  H2("B.7 Object Diagram"),
  ...figure(dg("21-object.png"), "Object diagram — a snapshot of the demo account's objects."),
];
const LAND = { maxW: 980, maxH: 590 };
const LAND1 = { maxW: 980, maxH: 520 }; // first page also holds the heading
const appBland = [
  H2("B.8 Sequence Diagrams (Design Level)"),
  P("The five main flows through the real classes (shown on landscape pages so they are readable)."),
  ...figure(dg("16-sd-scan.png"), "SD-1 — Scan an item through controller, service, AI model and models.", LAND1),
  new Paragraph({ children: [new PageBreak()] }),
  ...figure(dg("17-sd-redeem.png"), "SD-2 — Redeem a reward in one database transaction.", LAND),
  new Paragraph({ children: [new PageBreak()] }),
  ...figure(dg("18-sd-ticket.png"), "SD-3 — Send a support message with an instant answer.", LAND),
  new Paragraph({ children: [new PageBreak()] }),
  ...figure(dg("19-sd-ai.png"), "SD-4 — Ask the AI helper, with the rule-based fallback.", LAND),
  new Paragraph({ children: [new PageBreak()] }),
  ...figure(dg("20-sd-login.png"), "SD-5 — Sign in.", LAND),
  new Paragraph({ children: [new PageBreak()] }),
  H2("B.9 Communication Diagram"),
  ...figure(dg("22-communication.png"), "Communication diagram — the scan flow as numbered messages between objects.", LAND1),
];

const appC = [
  H1("Appendix C: To Be Determined List"),
  P("There are no open items: every item from earlier versions has been resolved."),
  table(["#", "Item", "Resolution"], [
    ["TBD-1", "Jira project screenshots.", "Added in Appendix D (version 2.1)."],
    ["TBD-2", "GitHub repository link.", "https://github.com/iimxer171-cmd/WasteWise (section 1.5)."],
  ], [1000, 3638, 5000]),
];

const appD = [
  new Paragraph({ children: [new PageBreak()] }),
  H1("Appendix D: Project Management in Jira"),
  P("The work was planned and tracked in a Jira Software project (**Waste Wise Gangsters**, key **KAN**) using Scrum. Each module of section 4 is an **epic**; each functional requirement is one work item under its module's epic, named after its requirement ID (e.g. \"FR-SCN-3\"), so the backlog traces one-to-one to this document. A ninth epic holds the documentation, model and quality tasks. Every item has a priority and a story-point estimate."),
  table(["Item", "Count"], [
    ["Epics (modules M1–M7 + documentation, model and quality)", "8"],
    ["Requirement work items (one per FR, 4.1–4.7)", "47"],
    ["Documentation, model and quality tasks", "10"],
    ["Sprints", "3 (all completed)"],
  ], [7638, 2000]),
  H2("D.1 Sprints"),
  table(["Sprint", "Goal", "Items", "Story points"], [
    ["WW Sprint 1", "Accounts (M1), scanning (M2), project set-up, database and the trained scanner model", "20", "68"],
    ["WW Sprint 2", "Rewards and dashboard (M3), leaderboard (M4), Help Center and support tickets (M5)", "19", "57"],
    ["WW Sprint 3", "AI helper (M6), phone access (M7), offline AI runtime, tests and the Phase 2 documents", "18", "62"],
  ], [1700, 5338, 1100, 1500]),
  H2("D.2 Screenshots"),
  ...figure(img("jira-1-summary.png"), "Jira project summary — all 65 work items done.", { maxW: 430 }),
  ...figure(img("jira-2-list.png"), "Work items: each epic (module) with its requirement items, priority and status."),
  ...figure(img("jira-3-timeline.png"), "Timeline: the eight epics across WW Sprints 1–3."),
  ...figure(img("jira-4-velocity.png"), "Velocity report: story points completed in each sprint (68, 57, 62)."),
];

// ───────────────────────────── build ─────────────────────────────
const doc = new Document({
  creator: "WasteWise team",
  title: "Software Requirements Specification for WasteWise",
  description: "SRS version 2.1 (Phase 2)",
  styles: L.styles,
  numbering: L.numbering,
  sections: [
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1134, right: 1134 } } }, children: cover },
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1134, right: 1134 }, pageNumbers: { start: 1 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "9FC5B0", space: 4 } }, children: [new TextRun({ text: "Software Requirements Specification for WasteWise — v2.1", font: "Arial", size: 16, color: "56695F" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Page ", font: "Arial", size: 16, color: "56695F" }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 16, color: "56695F" })] })] }) },
      children: [...s1, ...s2, ...s3, ...s4, ...s5, ...s6],
    },
    { properties: { page: { size: { width: 11906, height: 16838, orientation: d.PageOrientation.LANDSCAPE }, margin: { top: 800, bottom: 700, left: 1000, right: 1000 } } }, children: s6erd },
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1134, right: 1134 } } }, children: [...s6b, ...appA, ...appB] },
    { properties: { page: { size: { width: 11906, height: 16838, orientation: d.PageOrientation.LANDSCAPE }, margin: { top: 800, bottom: 700, left: 1000, right: 1000 } } }, children: appBland },
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1134, right: 1134 } } }, children: [...appC, ...appD] },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log("written", OUT, Math.round(buf.length / 1024), "KB");
});
