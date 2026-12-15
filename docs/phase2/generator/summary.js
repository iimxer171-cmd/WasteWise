// Builds "Summary project.docx" — a short explanation of the most important parts of WasteWise,
// followed by every diagram the grading rubric asks for, each labelled with what it is.
const fs = require("fs");
const path = require("path");
const L = require("./lib");
const { d, P, H1, H1keep, H2, bullet, table, figure, GREEN } = L;
const { Document, Packer, Paragraph, TextRun, AlignmentType, Header, Footer, PageNumber, BorderStyle, PageBreak, TableOfContents } = d;

const DIAG = path.join(__dirname, "diag");
const IMG = path.join(__dirname, "img");
const dg = (f) => path.join(DIAG, f);
const img = (f) => path.join(IMG, f);
const OUT = process.argv[2];


// A labelled diagram: bold rubric label above, the picture, and "Figure n. <what it shows>" under it.
const label = (text) => new Paragraph({ keepNext: true, spacing: { before: 200, after: 40 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text, bold: true, font: "Arial", size: 22, color: GREEN })] });
const diagram = (kind, file, caption, opts) => [label(kind), ...figure(file, `${kind} — ${caption}`, opts)];
const brk = () => new Paragraph({ children: [new PageBreak()] });

// ───────────────────────────── cover ─────────────────────────────
const cover = [
  new Paragraph({ spacing: { before: 2200 } }),
  new Paragraph({ style: "Title", children: [new TextRun("Summary project")] }),
  new Paragraph({ style: "Title", children: [new TextRun({ text: "WasteWise", size: 44 })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 600 }, children: [new TextRun({ text: "AI recycling-rewards website — Snap. Recycle. Earn.", font: "Arial", size: 28, color: "33473C" })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 80 }, children: [new TextRun({ text: "Short overview of the project and its diagrams — Phase 2", font: "Arial", size: 24, bold: true })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 200, after: 40 }, children: [new TextRun({ text: "Software Engineering project — Cairo, Egypt", font: "Arial", size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "15 December 2026", font: "Arial", size: 22 })] }),
  brk(),
  new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: "Contents", font: "Arial", size: 28, bold: true, color: GREEN })] }),
  new TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-2" }),
];

// ───────────────────────────── part 1: explanation ─────────────────────────────
const part1 = [
  H1("1. What WasteWise is"),
  P("**WasteWise** is a website that rewards people for recycling. The user takes a photo of an item (a plastic bottle, a can, a carton…), an AI model recognises the material, the user confirms which item it is, and they earn points. Points are exchanged for rewards from partner shops (a free coffee, a cinema ticket, vouchers), and a leaderboard ranks the most active recyclers."),
  H2("1.1 The problem"),
  bullet("Many people in Egypt don't know which household items are recyclable, and most have no reason to separate them."),
  bullet("Existing recycling apps need internet and online AI services, and rarely reward the user directly."),
  bullet("The presentation venue has **no internet**, so the whole system had to run offline on one laptop."),
  H2("1.2 Our solution"),
  bullet("Instant feedback: snap a photo and see what the item is made of and how many points it is worth."),
  bullet("A direct reward for every item, so recycling becomes a habit."),
  bullet("Everything runs **offline** on one laptop: website, database, the trained scanner model and a local AI assistant. Phones on the same Wi-Fi can use it too."),

  H1keep("2. Key features (7 modules)"),
  table(["Module", "What it does"], [
    ["M1 Accounts", "Sign up, sign in/out, 7-day sessions, two roles (user and staff), lock-out after 10 wrong passwords."],
    ["M2 Scanning", "Camera or uploaded photo → trained AI recognises the material → user confirms the item → points awarded once per photo."],
    ["M3 Rewards & Dashboard", "Six rewards with redeem codes (WW-XXXXXX), My rewards page, dashboard with points, items recycled, energy saved, rank, history and achievements."],
    ["M4 Leaderboard", "Ranking of all users by points with a top-3 podium; the signed-in user's row is highlighted."],
    ["M5 Help Center & Support", "24 help articles in 6 topics with instant search; support tickets with an instant answer from the matching article; staff inbox."],
    ["M6 AI Helper", "Chat assistant on every page (English and Arabic) answering from live database facts and the help articles; falls back to a rule-based helper if the model is off."],
    ["M7 Phone access", "Mobile layout with a bottom tab bar; phones on the same Wi-Fi open the site through a QR code."],
  ], [2400, 7238]),

  H1keep("3. How the important parts work"),
  H2("3.1 Scanning an item"),
  bullet("The photo is shrunk to at most 1,280 px and sent to the server."),
  bullet("The **trained scanner model** (MobileNetV2, trained by the team on 2,899 photos) recognises the material: cardboard, glass, metal, paper, plastic or not recyclable. Test accuracy: **86.4%**."),
  bullet("If the model is less than 99% sure, a local **vision-language model (Qwen3-VL 8B)** gives a second opinion. Together they reach **94.6%** on 277 unseen photos."),
  bullet("The user confirms the exact item from a short list (most likely first). Only then are points awarded, inside one database transaction."),
  bullet("Each photo is identified by its SHA-256 hash, so the same photo can never earn points twice."),
  H2("3.2 The AI helper"),
  bullet("For every question the back end gathers the facts (items, points, rewards, the 3 best-matching help articles and the user's own points and rank) and gives them to the model, so answers come from real data."),
  bullet("Calculations (which rewards you can afford, points still needed) are done by the back end, not the model."),
  bullet("It cannot change any data, refuses off-topic questions, and cites the help article it used."),
  H2("3.3 Security"),
  bullet("Passwords are stored only as salted **scrypt** hashes; session tokens are stored only as SHA-256 hashes."),
  bullet("Staff-only pages are protected on the server; users see only their own data and tickets."),
  bullet("Phone access is off by default (server reachable only from the laptop)."),

  H1keep("4. Architecture and design"),
  P("WasteWise uses a **layered client–server architecture** with the **Model–View–Controller (MVC)** pattern. The browser talks to one Node.js server through a REST/JSON API. Inside the server a request passes through middleware → routes → **controllers** → **services** (business rules) → **models** → the SQLite database. The React pages are the **views**."),
  H2("4.1 Design patterns used"),
  table(["Pattern", "Where", "Why"], [
    ["Singleton", "Database.getInstance()", "One shared database connection."],
    ["Strategy", "VisionService and AgentService implementations", "Switch the scanner / AI helper without changing controllers."],
    ["Adapter", "GeminiClient", "Wraps an online API in the same interface as the offline services."],
    ["Facade", "frontend/src/lib/api.ts", "One object for every server call."],
    ["Observer", "frontend/src/lib/store.ts", "Pages update when points or the user change."],
    ["Dependency Injection", "backend/src/container.js", "Builds every object once; tests pass fakes."],
    ["Chain of Responsibility", "Express middleware", "Security → authentication → permission → route → error handler."],
  ], [2300, 3600, 3738]),
  H2("4.2 Technology stack"),
  table(["Layer", "Technology"], [
    ["Front end (views)", "React 19, TanStack Router, Tailwind CSS 4, Vite"],
    ["Back end (controllers, services, models)", "Node.js 26, Express 5"],
    ["Database", "SQLite (built into Node), 9 tables"],
    ["Scanner AI", "MobileNetV2 trained with TensorFlow (Python), run with TensorFlow.js"],
    ["AI helper / second opinion", "Qwen3-VL 8B through llama.cpp, on the laptop's graphics card"],
    ["Project management", "Jira (Scrum): 8 epics, 57 work items, 3 sprints"],
  ], [3600, 6038]),
  H2("4.3 Database"),
  P("Nine tables: **users**, **sessions**, **catalog** (the 12 recyclable items), **scans**, **rewards**, **redemptions**, **contact_messages** (support tickets), **ticket_replies** and **help_articles**. Foreign keys, CHECK and UNIQUE constraints keep the data valid (for example, one award per user per photo)."),

  H1keep("5. Testing and project management"),
  bullet("**69 automated tests** run the real application on a temporary database — all 69 pass."),
  bullet("**41 manual test cases** (test-case template) were run by hand and recorded on video — all 41 pass."),
  bullet("Every requirement (47 functional, 21 non-functional) is traced to tests and to a Jira work item."),
  bullet("Work was planned in **Jira** using Scrum: one epic per module, one work item per requirement, three sprints (68, 57 and 62 story points)."),

  H1keep("6. Where each rubric item is"),
  table(["Rubric item", "Where to find it"], [
    ["SRS (IEEE template) + Jira", "WasteWise_SRS.pdf (Appendix D: Jira)"],
    ["Functional / non-functional requirements", "SRS sections 4 and 5"],
    ["Use-case diagram + detailed descriptions", "SRS 2.2 and section 4; Figure 1 here"],
    ["Activity diagrams", "SRS B.4; Figures 2–5 here"],
    ["Database specification (ERD, tables)", "SRS section 6; Figure 6 here"],
    ["Class diagram (updated)", "SRS B.2; Figure 7 here"],
    ["Sequence diagrams + SSDs", "SRS B.5 and B.8; Figures 8–17 here"],
    ["System architecture + patterns", "SRS 2.1 and B.1; Figures 18–19 here"],
    ["Implementation class diagram with MVC", "SRS B.3; Figure 20 here"],
    ["Front-end design", "SRS 3.1 (all screens); Figures 24–27 here"],
    ["Implementation (≥ 5 modules)", "7 modules, see section 2"],
    ["Test cases + manual execution + video", "WasteWise_Test_Cases.pdf + recorded video"],
    ["Bonus: design patterns", "Section 4.1 here; SRS B.1"],
    ["Bonus: object and communication diagrams", "SRS B.7 and B.9; Figures 21–22 here"],
    ["Bonus: responsive design", "Phone layout; Figure 27 here"],
    ["Bonus: poster", "WasteWise_Poster_A1.pdf (printed)"],
    ["Bonus: GitHub usage", "https://github.com/iimxer171-cmd/WasteWise"],
  ], [4400, 5238]),
];

// ───────────────────────────── part 2: diagrams ─────────────────────────────
const LAND = { maxW: 980, maxH: 560 };
const partDiagrams = [
  H1("7. Diagrams"),
  P("Each diagram below is labelled with the rubric item it belongs to."),
  ...diagram("Use-Case Diagram", dg("01-use-case.png"), "who uses each function of the system.", { maxH: 760 }),
  brk(),
  ...diagram("Activity Diagram", dg("07-act-scan.png"), "scanning an item.", { maxH: 820 }),
  brk(),
  ...diagram("Activity Diagram", dg("08-act-redeem.png"), "redeeming a reward.", { maxH: 820 }),
  brk(),
  ...diagram("Activity Diagram", dg("09-act-ticket.png"), "a support ticket from question to closing.", { maxH: 820 }),
  brk(),
  ...diagram("Activity Diagram", dg("10-act-ai.png"), "the AI helper answering a question.", { maxH: 760 }),
];
const partLand1 = [
  ...diagram("Database Specification — ERD", dg("04-erd.png"), "the 9 tables and their relationships.", LAND),
];
const partPortrait2 = [
  ...diagram("Class Diagram (Updated)", dg("05-class-domain.png"), "domain classes with attributes, operations and multiplicities.", { maxH: 780 }),
  brk(),
  ...diagram("System Sequence Diagram (SSD)", dg("11-ssd-scan.png"), "scan an item.", { maxW: 420, maxH: 700 }),
  ...diagram("System Sequence Diagram (SSD)", dg("12-ssd-redeem.png"), "redeem a reward.", { maxW: 420, maxH: 700 }),
  brk(),
  ...diagram("System Sequence Diagram (SSD)", dg("13-ssd-ticket.png"), "support ticket.", { maxW: 520, maxH: 760 }),
  brk(),
  ...diagram("System Sequence Diagram (SSD)", dg("14-ssd-ai.png"), "ask the AI helper.", { maxW: 400, maxH: 700 }),
  ...diagram("System Sequence Diagram (SSD)", dg("15-ssd-account.png"), "sign up, sign in, sign out.", { maxW: 380, maxH: 700 }),
];
const partLand2 = [
  ...diagram("Sequence Diagram", dg("16-sd-scan.png"), "scan an item through controller, service, AI model and models.", LAND),
  brk(),
  ...diagram("Sequence Diagram", dg("17-sd-redeem.png"), "redeem a reward.", LAND),
  brk(),
  ...diagram("Sequence Diagram", dg("18-sd-ticket.png"), "support ticket.", LAND),
  brk(),
  ...diagram("Sequence Diagram", dg("19-sd-ai.png"), "the AI helper answering.", LAND),
  brk(),
  ...diagram("Sequence Diagram", dg("20-sd-login.png"), "sign in.", LAND),
];
const partPortrait3 = [
  ...diagram("System Architecture", dg("02-architecture.png"), "layered client–server with MVC and a service layer.", { maxH: 760 }),
  brk(),
  ...diagram("System Architecture — Deployment", dg("03-deployment.png"), "everything runs on the laptop; phones are optional clients on the same Wi-Fi.", { maxH: 700 }),
  brk(),
  ...diagram("Implementation Class Diagram with MVC", dg("06-class-mvc.png"), "View, Controller, Service and Model layers.", { maxW: 660, maxH: 860 }),
  brk(),
  ...diagram("Object Diagram (bonus)", dg("21-object.png"), "a snapshot of the demo account's objects.", { maxH: 760 }),
];
const partLand3 = [
  ...diagram("Communication Diagram (bonus)", dg("22-communication.png"), "the scan flow as numbered messages between objects.", LAND),
];
const partPortrait4 = [
  ...diagram("State Diagram (extra)", dg("23-state-ticket.png"), "the states of a support ticket.", { maxH: 560 }),
  brk(),
  H2("Front-end design and responsive layout"),
  ...diagram("Front End Design", img("shot-home.jpg"), "Home page.", { maxH: 330 }),
  ...diagram("Front End Design", img("shot-scan.jpg"), "Scan page: the AI recognised metal and asks which item it is.", { maxH: 330 }),
  brk(),
  ...diagram("Front End Design", img("shot-dashboard.jpg"), "Dashboard: points, items recycled, energy saved, rank, history and achievements.", { maxH: 330 }),
  ...diagram("Responsive Design (Mobile)", img("shot-mobile-dashboard.jpg"), "phone layout with the bottom tab bar.", { maxH: 420 }),
];

// ───────────────────────────── build ─────────────────────────────
const A4 = { width: 11906, height: 16838 };
const portrait = { page: { size: A4, margin: { top: 1200, bottom: 1200, left: 1134, right: 1134 } } };
const landscape = { page: { size: { ...A4, orientation: d.PageOrientation.LANDSCAPE }, margin: { top: 800, bottom: 700, left: 1000, right: 1000 } } };
const header = { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "9FC5B0", space: 4 } }, children: [new TextRun({ text: "WasteWise — Summary project", font: "Arial", size: 16, color: "56695F" })] })] }) };
const footer = { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Page ", font: "Arial", size: 16, color: "56695F" }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 16, color: "56695F" })] })] }) };
const sec = (props, children) => ({ properties: props, headers: header, footers: footer, children });

const doc = new Document({
  creator: "WasteWise team",
  title: "Summary project — WasteWise",
  styles: L.styles,
  numbering: L.numbering,
  sections: [
    { properties: portrait, children: cover },
    sec({ ...portrait, page: { ...portrait.page, pageNumbers: { start: 1 } } }, [...part1, ...partDiagrams]),
    sec(landscape, partLand1),
    sec(portrait, partPortrait2),
    sec(landscape, partLand2),
    sec(portrait, partPortrait3),
    sec(landscape, partLand3),
    sec(portrait, partPortrait4),
  ],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("written", OUT, Math.round(b.length / 1024), "KB"); });
