// Builds WasteWise_Jira_Backlog.csv (Jira Cloud "Import issues -> CSV") from the SRS requirements in
// docs/phase2/generator/srs.js: one epic per module, one story per functional requirement, documentation/ML tasks.
// Run: node make-jira-csv.mjs
import { readFileSync, writeFileSync } from "node:fs";

const srs = readFileSync(new URL("../generator/srs.js", import.meta.url), "utf8");
const frs = [...srs.matchAll(/\["(FR-([A-Z]+)-(\d+))",\s*"((?:[^"\\]|\\.)*)"\]/g)].map((m) => ({ id: m[1], mod: m[2], n: +m[3], text: m[4].replace(/\\"/g, '"') }));

const MODULES = {
  ACC: { epic: "M1 Accounts and sessions", section: "4.1", sprint: "WW Sprint 1", why: "Sign up, sign in, sessions, roles (user / staff)." },
  SCN: { epic: "M2 Scanning items", section: "4.2", sprint: "WW Sprint 1", why: "Photo capture, trained scanner model, vision-AI second opinion, confirming the item, awarding points." },
  RWD: { epic: "M3 Rewards and dashboard", section: "4.3", sprint: "WW Sprint 2", why: "Rewards store, redeeming, My rewards codes, dashboard and environmental impact." },
  LDB: { epic: "M4 Leaderboard", section: "4.4", sprint: "WW Sprint 2", why: "Ranking of recyclers with the top-3 podium." },
  HLP: { epic: "M5 Help Center and support tickets", section: "4.5", sprint: "WW Sprint 2", why: "24 help articles, search, support tickets with instant answers and staff replies." },
  AI: { epic: "M6 AI helper", section: "4.6", sprint: "WW Sprint 3", why: "Offline language model (Qwen3-VL) answering from the database and help articles, with a rule-based fallback." },
  MOB: { epic: "M7 Phone access", section: "4.7", sprint: "WW Sprint 3", why: "Phones on the same Wi-Fi, QR page, responsive layout." },
};
const TASKS = [
  ["Set up the project: React front end, Express back end, SQLite, MVC folders", "WW Sprint 1", 5, "Bring the Phase 1 prototype into a local project with an MVC back end and a service layer."],
  ["Design the database schema and ERD (9 tables)", "WW Sprint 1", 3, "Tables, keys, constraints and migrations; ERD in the SRS section 6.1."],
  ["Train the scanner model (MobileNetV2 transfer learning)", "WW Sprint 1", 8, "TrashNet plus reviewed brand photos; evaluate on held-out photos; export for the website."],
  ["Set up the offline AI runtime (llama.cpp + model files)", "WW Sprint 3", 3, "Model starts with the website and stops with it; works without internet."],
  ["Write the automated test suite", "WW Sprint 3", 5, "Node test runner, throwaway database, all modules covered."],
  ["Write the manual test cases (test-case template)", "WW Sprint 3", 3, "Manual black-box cases traced to the requirements."],
  ["Write the SRS (IEEE template)", "WW Sprint 3", 8, "Functional and non-functional requirements, use-case descriptions, database specification, analysis models."],
  ["Draw the UML diagrams", "WW Sprint 3", 5, "Use-case, class (domain and MVC implementation), activity, SSDs, sequence, state, object, communication, architecture, deployment, ERD."],
  ["Design the A1 project poster", "WW Sprint 3", 3, "Overview, problem statement, architecture, technology stack, key features, screenshots."],
  ["Record the showcase video", "WW Sprint 3", 2, "Feature tour of the real website for the discussion."],
];

const csvCell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const rows = [["Issue Id", "Parent Id", "Issue Type", "Summary", "Description", "Priority", "Story Points", "Sprint", "Labels"]];
let id = 1;
const summaryOf = (fr) => {
  let t = fr.text.replace(/^(The system|The AI helper|The back end, not the model,|If [^,]+,\s*the system)\s+shall\s+/i, "");
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length > 110) t = t.slice(0, 110).replace(/\s+\S*$/, "") + "…";
  return `${fr.id} · ${t}`;
};
for (const [code, m] of Object.entries(MODULES)) {
  const epicId = id++;
  rows.push([epicId, "", "Epic", m.epic, `${m.why} Requirements: SRS section ${m.section}.`, "High", "", "", `module,${code.toLowerCase()}`]);
  for (const fr of frs.filter((f) => f.mod === code)) {
    const pts = fr.text.length > 220 ? 5 : fr.text.length > 120 ? 3 : 2;
    rows.push([id++, epicId, "Story", summaryOf(fr), `${fr.text}\n\nAcceptance criteria: the behaviour above works on the final system; traced in SRS ${m.section} (${fr.id}) and in the test cases.`, fr.n <= 3 ? "High" : "Medium", pts, m.sprint, `requirement,${code.toLowerCase()}`]);
  }
}
const docEpic = id++;
rows.push([docEpic, "", "Epic", "Documentation, model and quality", "SRS, UML, tests, poster, video, the scanner model and the offline AI runtime.", "High", "", "", "docs"]);
for (const [s, sprint, pts, d] of TASKS) rows.push([id++, docEpic, "Task", s, d, "Medium", pts, sprint, "docs"]);

writeFileSync(new URL("./WasteWise_Jira_Backlog.csv", import.meta.url), rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n", "utf8");
console.log(`epics ${rows.filter((r) => r[2] === "Epic").length}, stories ${rows.filter((r) => r[2] === "Story").length}, tasks ${rows.filter((r) => r[2] === "Task").length}; sprints: ${[...new Set(rows.slice(1).map((r) => r[7]).filter(Boolean))].join(", ")}`);
