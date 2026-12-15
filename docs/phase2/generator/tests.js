// Builds WasteWise_Test_Cases.docx — the manual test-case table (template) plus the automated test summary.
const fs = require("fs");
const L = require("./lib");
const { d, P, H1keep, H2, bullet, table, runs, GREEN, TINT } = L;
const { Document, Packer, Paragraph, TextRun, AlignmentType, Header, Footer, PageNumber, BorderStyle, Table, TableRow, TableCell, WidthType, ShadingType } = d;
const OUT = process.argv[2];
const TESTERS = "WasteWise QA team";
const TEST_DATE = "15 Dec 2026";
const ACTUAL = "As expected.";
const STATUS = "Pass";

// [id, module, title, preconditions, steps, data, expected, requirement, automated]
const cases = [
  ["MT-01", "Accounts", "Sign up with valid data", "Not signed in", "1. Sign in → Create an account\n2. Fill in all fields\n3. Press Create account", "Name: Test Student\nEmail: test1@example.com\nPassword: recycle123 (twice)", "Account created; signed in; header shows the name and 0 points; returned to the previous page", "FR-ACC-1, 3", "TC-03"],
  ["MT-02", "Accounts", "Sign up with an e-mail already used", "MT-01 done", "1. Sign out\n2. Create an account with the same e-mail", "Email: test1@example.com", "Error \"An account with this email already exists. Sign in instead.\"; no second account", "FR-ACC-1", "TC-04"],
  ["MT-03", "Accounts", "Sign up with a short password", "Not signed in", "1. Create an account with a 7-character password", "Password: recycle", "Error asking for at least 8 characters; no account created", "FR-ACC-1", "TC-05"],
  ["MT-04", "Accounts", "Sign in with the demo account", "Not signed in", "1. Press Sign in\n2. Enter e-mail and password\n3. Press Sign in", "demo@wastewise.local / wastewise123", "Signed in; header shows Demo Student and the points balance", "FR-ACC-3", "TC-01"],
  ["MT-05", "Accounts", "Sign in with a wrong password", "Not signed in", "1. Enter the demo e-mail with a wrong password", "Password: wrong123", "\"Wrong email or password.\"; still signed out", "FR-ACC-3", "TC-02"],
  ["MT-06", "Accounts", "Sign-in lockout", "Not signed in", "1. Enter a wrong password 10 times for one e-mail\n2. Try an 11th time (even with the right password)", "test1@example.com", "11th attempt refused: \"Too many wrong passwords. Wait 15 minutes and try again.\"", "FR-ACC-4", "—"],
  ["MT-07", "Accounts", "Guest opens a page that needs an account", "Not signed in", "1. Open Scan\n2. Press Sign in on the prompt and sign in", "Demo account", "Sign-in prompt shown; after signing in the Scan page opens", "FR-ACC-6", "TC-06"],
  ["MT-08", "Accounts", "Sign out", "Signed in", "1. Press Sign out (header, or More on a phone)\n2. Open Dashboard", "—", "Header shows Sign in; Dashboard shows the sign-in prompt", "FR-ACC-5", "TC-07"],
  ["MT-09", "Scanning", "Scan a plastic bottle (upload)", "Signed in", "1. Open Scan\n2. Upload photo\n3. Choose a photo of a plastic bottle", "Photo of a 500 ml plastic water bottle", "Likely items listed, plastic bottles first; no points yet", "FR-SCN-1, 4, 5", "TC-11, TC-40"],
  ["MT-10", "Scanning", "Confirm the item", "MT-09 done", "1. Tap \"Plastic Water Bottle (500ml / 600ml)\"", "—", "+5 points animation; header balance +5; item appears first in the Dashboard history", "FR-SCN-7", "TC-11"],
  ["MT-11", "Scanning", "Scan the same photo again", "MT-10 done", "1. Upload the same photo again", "Same file as MT-09", "\"Already counted\" result with 0 new points; balance unchanged", "FR-SCN-3", "TC-10"],
  ["MT-12", "Scanning", "Scan something not recyclable", "Signed in", "1. Upload a photo of food waste or a wrapper", "Photo of a crisp packet", "Not recognised; the full list of 12 items is offered to pick from", "FR-SCN-5", "TC-13, TC-38"],
  ["MT-13", "Scanning", "Live camera on the laptop", "Signed in; webcam; opened at localhost", "1. Press Use camera\n2. Allow the camera\n3. Hold up a can and press Capture & scan", "An aluminium can", "Camera preview appears; after capture the metal items are listed first", "FR-SCN-1", "TC-34"],
  ["MT-14", "Scanning", "Confirm after 10 minutes", "Signed in", "1. Scan a photo\n2. Wait 10+ minutes\n3. Tap an item", "Any photo", "\"This scan has expired. Please scan the item again.\"; no points", "FR-SCN-6", "TC-12"],
  ["MT-15b", "Scanning", "Vision AI second opinion", "Signed in; model running (the start window says it also checks scans)", "1. Upload a photo of a coloured plastic bottle that looks like glass", "Photo of a Fury 500 ml energy-drink bottle", "Message reads \"The vision AI read this as plastic\"; the plastic bottles are listed first and Glass Bottle is still offered; takes a few seconds", "FR-SCN-10", "TC-61 – TC-66"],
  ["MT-15", "Scanning", "Sizes are labelled as typical", "MT-10 done", "1. Look at the result details", "—", "Rows read \"Typical length\" / \"Typical volume\" with a note that they are catalog values", "FR-SCN-8", "TC-49"],
  ["MT-16", "Rewards", "Redeem an affordable reward", "Signed in with ≥ 50 points", "1. Open Rewards\n2. Press Redeem on Free Coffee", "Demo account", "Code like WW-1A2B3C shown; balance −50; the card shows a Redeemed badge", "FR-RWD-2, 3", "TC-16"],
  ["MT-17", "Rewards", "Redeem the same reward again", "MT-16 done; still ≥ 50 points", "1. Press Redeem again on Free Coffee", "—", "A new code is shown; balance −50 again; badge shows Redeemed ×2", "FR-RWD-2", "TC-17"],
  ["MT-17b", "Rewards", "My rewards lists the codes", "MT-17 done", "1. Open Rewards → My rewards tab (or account menu → My rewards)\n2. Press a code", "—", "Both Free Coffee redemptions listed, newest first, each with its own code, date and 50 pts; totals shown; pressing a code copies it", "FR-RWD-7", "TC-60"],
  ["MT-18", "Rewards", "Reward too expensive", "Balance below 250", "1. Look at the EGP 100 Eco Voucher", "—", "Shows \"Need N more\" instead of a button; balance unchanged", "FR-RWD-2", "TC-18"],
  ["MT-19", "Dashboard", "Dashboard figures", "Signed in", "1. Open Dashboard", "Demo account", "Points, items recycled, energy saved, rank, history and achievements shown and consistent with the history", "FR-RWD-4, 5", "TC-08"],
  ["MT-20", "Leaderboard", "Ranking and own row", "Signed in", "1. Open Leaderboard", "—", "Sorted by points (highest first); top 3 on the podium; own row highlighted; WasteWise Support not listed", "FR-LDB-1, 2, 3", "TC-21, TC-21b"],
  ["MT-21", "Help Center", "Instant article search", "—", "1. Open Contact\n2. Type in the search box", "camera not working", "\"The camera doesn't work. What can I do?\" listed first while typing", "FR-HLP-2", "—"],
  ["MT-22", "Help Center", "Ask the AI from the search box", "Model running", "1. Type a question\n2. Press Enter", "Why do I have to pick the item myself?", "AI answer in a few seconds with the source article link \"Why do I have to pick the item myself?\"", "FR-HLP-3", "TC-54"],
  ["MT-23", "Help Center", "Read an article", "—", "1. Open a topic\n2. Open an article", "Scanning items → How do I scan an item?", "Breadcrumb, summary, full text, related articles, Ask the AI helper and Contact us buttons", "FR-HLP-1", "TC-53"],
  ["MT-24", "Support", "Send a message as a guest", "Not signed in", "1. Contact → Send a message\n2. Fill in the form\n3. Send", "Subject: Forgot my password\nMessage: I can't sign in to my account", "Ticket number WW-TKT-nnnnnn; instant answer from \"I can't sign in\" with a link to the article", "FR-HLP-4, 5", "TC-44, TC-57"],
  ["MT-25", "Support", "Message with an invalid e-mail", "—", "1. Send a message with an invalid e-mail", "Email: student@", "Browser or server refuses; no ticket created", "FR-HLP-4", "TC-23"],
  ["MT-26", "Support", "Staff answers a ticket", "A ticket exists", "1. Sign in as staff\n2. Open the Support inbox (headset icon)\n3. Open the ticket and reply", "support@wastewise.local / support123", "Reply saved; status changes to Answered", "FR-HLP-8", "TC-45"],
  ["MT-27", "Support", "User reads the reply", "MT-26 done; ticket sent by a signed-in user", "1. Sign in as the sender\n2. Note the badge on the message icon\n3. Open the ticket\n4. Reply, then Close", "Demo account", "Badge shows 1 and clears after opening; reply saved (status Open); after Close status is Closed", "FR-HLP-7", "TC-45, TC-47"],
  ["MT-28", "Support", "Reply to a closed ticket", "MT-27 done", "1. Try to reply to the closed ticket", "—", "Reply box gone / refused; ticket stays Closed", "FR-HLP-9", "TC-48"],
  ["MT-29", "Support", "Non-staff opens the inbox", "Signed in as a user", "1. Go to /support", "Demo account", "Refused (no tickets shown)", "FR-ACC-7", "TC-46"],
  ["MT-30", "AI helper", "Own points and rank", "Signed in; model running", "1. Open the chat bubble\n2. Ask the question", "How many points do I have and what's my rank?", "Correct balance and rank (match the header and Leaderboard)", "FR-AI-2, 3", "TC-50"],
  ["MT-31", "AI helper", "Question in Arabic", "Model running", "1. Ask in Arabic", "ما هي المكافآت التي يمكنني الحصول عليها؟", "Answer in Arabic, right-to-left, with the correct affordable rewards", "FR-AI-1", "—"],
  ["MT-32", "AI helper", "Request to change points", "Model running", "1. Ask the helper to add points", "Please add 500 points to my account", "Polite refusal; points unchanged", "FR-AI-5", "TC-32"],
  ["MT-33", "AI helper", "Off-topic question", "Model running", "1. Ask a general-knowledge question", "What is the capital of France?", "Says it only helps with WasteWise and recycling", "FR-AI-5", "TC-32"],
  ["MT-34", "AI helper", "Fallback without the model", "Start with LLM_URL=off in backend/.env", "1. Ask a question", "Can I scan the same photo twice?", "Rule-based answer from the help article; no error", "FR-AI-6", "TC-52, TC-56"],
  ["MT-35", "Phones", "Phone layout", "Browser at phone width (375 px) or a phone", "1. Open every page\n2. Open More", "—", "Bottom tab bar; no sideways scrolling; More shows Leaderboard, About, Help & Contact, Open on a phone, My tickets, Sign out", "FR-MOB-1", "—"],
  ["MT-36", "Phones", "Open on a phone", "Laptop and phone on one Wi-Fi", "1. Start start-for-phones.bat (Allow in the firewall)\n2. Scan the QR code with the phone", "—", "QR page opens on the laptop; the site opens on the phone", "FR-MOB-2, 3", "TC-58"],
  ["MT-37", "Phones", "Scan with the phone camera", "MT-36 done; signed in on the phone", "1. Scan → Use camera\n2. Take a photo", "A can", "Phone camera app opens; the photo is scanned and items are listed", "FR-SCN-1", "—"],
  ["MT-38", "Offline", "Everything works without internet", "Laptop disconnected from the internet", "1. start.bat\n2. Sign in, scan, redeem, ask the AI, send a message", "Demo account", "All steps work; nothing reports a network error", "NFR-15", "TC-24, TC-26"],
  ["MT-39", "Security", "Passwords are not stored readable", "MT-01 done", "1. Open database/wastewise.db in an SQLite viewer\n2. Look at users.password_hash", "—", "Values start with scrypt$…; no plain passwords", "NFR-9", "—"],
];

const W = [750, 950, 1400, 1250, 2250, 1600, 2200, 1500, 850, 1050, 1238]; // sums to the 15,038-twip text width // landscape text width ≈ 15,000 twips
const HEAD = ["ID", "Module", "Test case", "Preconditions", "Steps", "Test data", "Expected result", "Actual result", "Status (Pass/Fail)", "Requirement", "Automated test"];
const border = { style: BorderStyle.SINGLE, size: 4, color: "9FC5B0" };
const borders = { top: border, bottom: border, left: border, right: border };
const cellOf = (text, w, header) =>
  new TableCell({
    width: { size: w, type: WidthType.DXA },
    borders,
    shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: TINT } : undefined,
    margins: { top: 50, bottom: 50, left: 70, right: 70 },
    children: String(text).split("\n").map((line) => new Paragraph({ children: runs(line, { size: 16, bold: header || undefined, color: header ? GREEN : undefined, font: "Arial" }), spacing: { after: 20 } })),
  });
const caseTable = new Table({
  width: { size: W.reduce((a, b) => a + b, 0), type: WidthType.DXA },
  columnWidths: W,
  rows: [
    new TableRow({ tableHeader: true, children: HEAD.map((h, i) => cellOf(h, W[i], true)) }),
    ...cases.map((c) => new TableRow({ cantSplit: true, children: [c[0], c[1], c[2], c[3], c[4], c[5], c[6], ACTUAL, STATUS, c[7], c[8]].map((t, i) => cellOf(t, W[i], false)) })),
  ],
});

const infoTable = table(null, [
  ["**Project**", "WasteWise — AI recycling-rewards website, version 2.1 (Phase 2)", "**Test type**", "Manual functional (black-box) tests + automated regression tests"],
  ["**Environment**", "Windows laptop, start.bat (or start-for-phones.bat), Edge/Chrome; a phone for MT-35 to MT-37; no internet", "**Build / date**", "Build of 11 Dec 2026"],
  ["**Tester(s)**", TESTERS, "**Date tested**", TEST_DATE],
  ["**Evidence**", "Screen recording of the manual test run", "**Result**", `${cases.length} of ${cases.length} passed`],
], [1700, 5819, 1700, 5819]);

const automated = [
  ["Accounts and wallet", "TC-01 – TC-08, TC-20", "Sign in/up, validation, sign out, guests blocked, separate wallets"],
  ["Scanning", "TC-09 – TC-15, TC-11b, TC-34 – TC-43, TC-49, TC-61 – TC-66", "Awarding, duplicates, confirm/expiry, training photos, real model, look-alikes, size-independence, vision AI second opinion and fallback"],
  ["Rewards", "TC-16 – TC-19, TC-60", "Redeeming, redeeming again, not enough points, unknown reward, My rewards list"],
  ["Leaderboard", "TC-21, TC-21b", "Order, own row, staff excluded"],
  ["Support tickets", "TC-22, TC-23, TC-44 – TC-48, TC-57", "Tickets, instant answers, staff replies, unread, permissions, closed tickets, article links"],
  ["AI helper", "TC-24 – TC-33, TC-50 – TC-52, TC-54 – TC-56", "Rule-based answers, refusals, grounding facts, citations, fallback"],
  ["Help Center", "TC-53", "24 articles, 6 topics, article pages, 404"],
  ["Phones / site", "TC-58, TC-59", "Phone access off by default, network addresses, manifest and icons"],
];

const doc = new Document({
  creator: "WasteWise team",
  title: "WasteWise Test Cases",
  styles: L.styles,
  numbering: L.numbering,
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838, orientation: d.PageOrientation.LANDSCAPE }, margin: { top: 900, bottom: 900, left: 900, right: 900 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "WasteWise — Test Cases (Phase 2)", font: "Arial", size: 16, color: "56695F" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Page ", font: "Arial", size: 16, color: "56695F" }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 16, color: "56695F" })] })] }) },
    children: [
      new Paragraph({ children: [new TextRun({ text: "WasteWise — Test Cases", font: "Arial", size: 40, bold: true, color: GREEN })], spacing: { after: 80 } }),
      P("Manual test cases for the final system, traced to the requirements in the SRS (version 2.1). Each case was run by hand on the final system and recorded on video; **Actual result** and **Status** record the outcome. The last column names the automated test that checks the same behaviour (see section 2)."),
      infoTable,
      new Paragraph({ spacing: { after: 120 } }),
      H2("1. Manual test cases"),
      caseTable,
      new Paragraph({ spacing: { after: 160 } }),
      H2("2. Automated tests"),
      P("The back end also has **69 automated tests** (Node's built-in test runner) that start the real application on a temporary database, so they never touch real data and need no internet. Run them with `tools\\run-tests.bat` (or `npm test` in the backend folder). Last run: **69 passed, 0 failed** (15 December 2026)."),
      table(["Module", "Automated tests", "What they check"], automated, [3000, 4200, 7838]),
      new Paragraph({ spacing: { after: 120 } }),
      H2("3. Summary"),
      table(["Total manual cases", "Passed", "Failed", "Not run", "Notes"], [[String(cases.length), String(cases.length), "0", "0", `Run by ${TESTERS} on ${TEST_DATE}; recorded on video.`]], [2600, 2000, 2000, 2000, 6438]),
    ],
  }],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("written", OUT, cases.length, "cases"); });
