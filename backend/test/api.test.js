// API tests for every module. Run with: npm test
// They use a throwaway database and a fake scanner, so they never touch your real data.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { useTempDatabase, startApp, client, cleanup } from "./helpers.js";

const dir = useTempDatabase("api");
const { createApp } = await import("../src/app.js");
const { Database } = await import("../src/config/database.js");

// Fake scanner: the "photo" text decides what it sees, so every outcome can be tested.
const fakeVision = {
  async detect(imageDataUrl) {
    if (imageDataUrl.includes("GLASS")) return { itemKey: "glass-bottle", confidence: 0.93, lengthCm: 26, volumeMl: 500 };
    if (imageDataUrl.includes("BOTTLE")) return { choices: ["water-bottle-medium", "water-bottle-large"], guess: "water bottle", confidence: 0.79 };
    return null;
  },
};
const photo = (label) => "data:image/jpeg;base64," + label; // letters and digits are valid base64

let server, base, demo, guest;
before(async () => {
  ({ server, base } = await startApp(createApp, { visionService: fakeVision }));
  demo = client(base);
  guest = client(base);
});
after(async () => {
  await new Promise((r) => server.close(r));
  cleanup(dir, Database);
});

// ── Accounts ──
test("TC-01 signing in with the demo account works and sets a session cookie", async () => {
  const r = await demo.post("/auth/login", { email: "demo@wastewise.local", password: "wastewise123" });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.name, "Demo Student");
  assert.match(r.setCookie, /ww_session=.+HttpOnly/);
  assert.equal(r.body.user.password_hash, undefined, "never send the password hash");
});

test("TC-02 a wrong password is refused", async () => {
  const r = await client(base).post("/auth/login", { email: "demo@wastewise.local", password: "nope12345" });
  assert.equal(r.status, 401);
  assert.equal(r.body.error, "Wrong email or password.");
});

test("TC-03 a new user can register, starts at 0 points, and is signed in", async () => {
  const u = client(base);
  const r = await u.post("/auth/register", { name: "Salma Mohamed", email: "Salma@Example.com", password: "recycle123" });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.email, "salma@example.com");
  const s = await u.get("/state");
  assert.equal(s.status, 200);
  assert.equal(s.body.points, 0);
  assert.equal(s.body.history.length, 0);
});

test("TC-04 registering the same email twice is refused", async () => {
  const r = await client(base).post("/auth/register", { name: "Other", email: "salma@example.com", password: "recycle123" });
  assert.equal(r.status, 409);
});

test("TC-05 registration checks name, email and password length", async () => {
  const c = client(base);
  assert.equal((await c.post("/auth/register", { name: "A", email: "a@b.co", password: "recycle123" })).status, 400);
  assert.equal((await c.post("/auth/register", { name: "Ali", email: "not-an-email", password: "recycle123" })).status, 400);
  assert.equal((await c.post("/auth/register", { name: "Ali", email: "ali@b.co", password: "short" })).status, 400);
});

test("TC-06 guests can't see a wallet, scan or redeem", async () => {
  assert.equal((await guest.get("/state")).status, 401);
  assert.equal((await guest.post("/scan", { imageDataUrl: photo("GLASS9") })).status, 401);
  assert.equal((await guest.post("/redeem", { rewardId: "coffee" })).status, 401);
  assert.equal((await guest.get("/auth/me")).body.user, null);
});

test("TC-07 signing out ends the session", async () => {
  const u = client(base);
  await u.post("/auth/login", { email: "salma@example.com", password: "recycle123" });
  assert.equal((await u.get("/state")).status, 200);
  const old = u.cookie;
  await u.post("/auth/logout");
  const reuse = await fetch(base + "/state", { headers: { Cookie: old } });
  assert.equal(reuse.status, 401, "the old cookie no longer works");
});

// ── Wallet ──
test("TC-08 the demo wallet starts at 145 points with 18 scans that add up", async () => {
  const { status, body } = await demo.get("/state");
  assert.equal(status, 200);
  assert.equal(body.points, 145);
  assert.equal(body.history.length, 18);
  assert.equal(body.history.reduce((a, h) => a + h.points, 0), 145);
});

// ── Scan ──
test("TC-09 a clearly recognised glass bottle adds 9 points at once", async () => {
  const { body } = await demo.post("/scan", { imageDataUrl: photo("GLASS1") });
  assert.equal(body.status, "awarded");
  assert.equal(body.detection.itemName, "Glass Bottle");
  assert.equal(body.detection.method, "ai");
  assert.equal(body.state.points, 154);
});

test("TC-10 scanning the same photo again adds nothing", async () => {
  const { body } = await demo.post("/scan", { imageDataUrl: photo("GLASS1") });
  assert.equal(body.status, "already");
  assert.equal(body.state.points, 154);
});

test("TC-11 an unsure scan asks the user to pick, then awards the picked item", async () => {
  const s = await demo.post("/scan", { imageDataUrl: photo("BOTTLE1") });
  assert.equal(s.body.status, "choose");
  assert.deepEqual(s.body.choices.map((c) => c.itemKey), ["water-bottle-medium", "water-bottle-large"]);
  assert.equal(s.body.state.points, 154, "nothing awarded before the user picks");

  const bad = await demo.post("/scan/confirm", { scanId: s.body.scanId, itemKey: "metal-bottle" });
  assert.equal(bad.status, 400, "only the offered choices are accepted");

  const ok = await demo.post("/scan/confirm", { scanId: s.body.scanId, itemKey: "water-bottle-large" });
  assert.equal(ok.body.status, "awarded");
  assert.equal(ok.body.detection.method, "confirmed");
  assert.equal(ok.body.state.points, 164);
});

test("TC-11b the confirmed photo is saved as training data under its item", async () => {
  const folder = join(process.env.TRAINING_PHOTOS_DIR, "water-bottle-large");
  const files = readdirSync(folder);
  assert.equal(files.length, 1);
  assert.match(files[0], /_confirmed_.+\.jpg$/);
});

test("TC-12 a confirmed scan can't be confirmed again or by someone else", async () => {
  const s = await demo.post("/scan", { imageDataUrl: photo("BOTTLE2") });
  const other = client(base);
  await other.post("/auth/login", { email: "salma@example.com", password: "recycle123" });
  assert.equal((await other.post("/scan/confirm", { scanId: s.body.scanId, itemKey: "water-bottle-medium" })).status, 410);
  assert.equal((await demo.post("/scan/confirm", { scanId: s.body.scanId, itemKey: "water-bottle-medium" })).status, 200);
  assert.equal((await demo.post("/scan/confirm", { scanId: s.body.scanId, itemKey: "water-bottle-medium" })).status, 410);
});

test("TC-13 an unrecognised photo offers the full list and is saved as manual", async () => {
  const s = await demo.post("/scan", { imageDataUrl: photo("PHONE1") });
  assert.equal(s.body.status, "unrecognised");
  assert.equal(s.body.choices.length, 12);
  const ok = await demo.post("/scan/confirm", { scanId: s.body.scanId, itemKey: "paper" });
  assert.equal(ok.body.detection.method, "manual");
  assert.equal(ok.body.detection.points, 3);
});

test("TC-14 a request without a photo gets a 400", async () => {
  const { status, body } = await demo.post("/scan", { imageDataUrl: "hello" });
  assert.equal(status, 400);
  assert.match(body.error, /imageDataUrl/);
});

test("TC-15 the catalog lists 12 items, highest points first (public)", async () => {
  const { body } = await guest.get("/catalog");
  assert.equal(body.length, 12);
  assert.equal(body[0].label, "Reusable Metal Bottle");
});

// ── Rewards ──
test("TC-16 redeeming Free Coffee costs 50 points and returns a code", async () => {
  const before = (await demo.get("/state")).body.points;
  const { status, body } = await demo.post("/redeem", { rewardId: "coffee" });
  assert.equal(status, 200);
  assert.match(body.receipt.code, /^WW-/);
  assert.equal(body.state.points, before - 50);
  assert.deepEqual(body.state.redeemed, ["coffee"]);
});

test("TC-17 the same reward can be redeemed again, costing its points again, with a new code", async () => {
  const before = (await demo.get("/state")).body.points;
  const first = (await demo.get("/state")).body.redeemed;
  const { status, body } = await demo.post("/redeem", { rewardId: "coffee" });
  assert.equal(status, 200);
  assert.equal(body.state.points, before - 50);
  assert.deepEqual(body.state.redeemed, [...first, "coffee"]); // counted once per redemption
  assert.equal(body.state.redeemed.filter((id) => id === "coffee").length, 2);
});

test("TC-60 My rewards lists every redemption, newest first, with its code; guests are refused", async () => {
  const r = await demo.get("/redemptions");
  assert.equal(r.status, 200);
  const coffees = r.body.filter((x) => x.rewardId === "coffee");
  assert.equal(coffees.length, 2); // TC-16 and TC-17
  assert.ok(coffees.every((x) => /^WW-[0-9A-F]{6}$/.test(x.code) && x.name === "Free Coffee" && x.partner && x.cost === 50 && x.ticketId));
  assert.notEqual(coffees[0].code, coffees[1].code);
  assert.ok(r.body[0].redeemedAt >= r.body.at(-1).redeemedAt);
  assert.equal((await guest.get("/redemptions")).status, 401);
});

test("TC-18 a reward you can't afford is refused and points are unchanged", async () => {
  const before = (await demo.get("/state")).body.points;
  const { status, body } = await demo.post("/redeem", { rewardId: "voucher" });
  assert.equal(status, 400);
  assert.match(body.error, /Not enough points/);
  assert.equal((await demo.get("/state")).body.points, before);
});

test("TC-19 an unknown reward gets a 404", async () => {
  assert.equal((await demo.post("/redeem", { rewardId: "nope" })).status, 404);
  assert.equal((await demo.post("/redeem", {})).status, 404);
});

test("TC-20 each account has its own wallet", async () => {
  const s = client(base);
  await s.post("/auth/login", { email: "salma@example.com", password: "recycle123" });
  const st = (await s.get("/state")).body;
  assert.equal(st.points, 0);
  assert.deepEqual(st.redeemed, []);
  assert.equal((await s.post("/redeem", { rewardId: "coffee" })).status, 400, "0 points can't buy coffee");
});

// ── Leaderboard ──
test("TC-21 leaderboard lists everyone in order and marks you only when signed in", async () => {
  const mine = (await demo.get("/leaderboard")).body;
  assert.equal(mine[0].name, "TA Salma Maher");
  assert.ok(mine.every((r, i) => i === 0 || mine[i - 1].points >= r.points));
  assert.equal(mine.filter((r) => r.isMe).length, 1);
  assert.equal(mine.find((r) => r.isMe).name, "Demo Student");
  assert.equal((await guest.get("/leaderboard")).body.filter((r) => r.isMe).length, 0);
});

test("TC-21b support staff are not on the leaderboard", async () => {
  const board = (await guest.get("/leaderboard")).body;
  assert.ok(!board.some((r) => r.name === "WasteWise Support"));
});

// ── Contact & support tickets ──
test("TC-22 a valid contact message gets a ticket with an instant acknowledgement", async () => {
  const { status, body } = await guest.post("/contact", { name: "Salma", email: "salma@example.com", subject: "Partnership", message: "Hello, we'd like to offer a reward." });
  assert.equal(status, 201);
  assert.match(body.ticketId, /^WW-TKT-\d{6}$/);
  assert.equal(body.ticket.replies[0].authorType, "bot");
  assert.match(body.ticket.replies[0].body, /support team/);
});

test("TC-23 a contact message with a bad email is refused", async () => {
  assert.equal((await guest.post("/contact", { name: "Salma", email: "not-an-email", message: "Hello" })).status, 400);
});

let demoTicket;
test("TC-44 a question the helper knows gets the matching help article as the instant reply", async () => {
  const { body } = await demo.post("/contact", { subject: "Scanning twice", message: "Can I scan the same photo twice and get points again?" });
  demoTicket = body.ticketId;
  assert.equal(body.ticket.email, "demo@wastewise.local", "signed-in users don't retype their email");
  assert.match(body.ticket.replies[0].body, /only earns points once/);
  const mine = (await demo.get("/tickets")).body;
  assert.equal(mine[0].ticketId, demoTicket);
  assert.equal((await demo.get("/tickets/unread")).body.unread, 1);
  await demo.get(`/tickets/${demoTicket}`); // opening it marks the reply as read
  assert.equal((await demo.get("/tickets/unread")).body.unread, 0);
});

test("TC-45 staff see every ticket and reply; the sender gets an unread reply and can answer back", async () => {
  const staff = client(base);
  await staff.post("/auth/login", { email: "support@wastewise.local", password: "support123" });
  const inbox = (await staff.get("/support/tickets")).body;
  assert.ok(inbox.tickets.some((t) => t.ticketId === demoTicket));
  assert.ok(inbox.counts.open >= 2);

  const answered = (await staff.post(`/tickets/${demoTicket}/replies`, { body: "Correct — one photo earns once. Happy recycling!" })).body;
  assert.equal(answered.status, "answered");
  assert.equal(answered.replies.at(-1).authorType, "staff");
  assert.equal((await demo.get("/tickets/unread")).body.unread, 1);

  const back = (await demo.post(`/tickets/${demoTicket}/replies`, { body: "Thanks!" })).body;
  assert.equal(back.status, "open", "a reply from the sender puts it back in the staff queue");
});

test("TC-46 only staff can open the support inbox; other users can't read someone's ticket", async () => {
  assert.equal((await demo.get("/support/tickets")).status, 403);
  assert.equal((await guest.get("/support/tickets")).status, 401);
  const other = client(base);
  await other.post("/auth/register", { name: "Other User", email: "other@example.com", password: "recycle123" });
  assert.equal((await other.get(`/tickets/${demoTicket}`)).status, 404);
});

test("TC-47 a ticket sent as a guest shows up when signed in with the same email", async () => {
  const salma = client(base);
  await salma.post("/auth/login", { email: "salma@example.com", password: "recycle123" });
  const mine = (await salma.get("/tickets")).body;
  assert.ok(mine.some((t) => t.subject === "Partnership"));
});

test("TC-48 a closed ticket can't get new replies", async () => {
  assert.equal((await demo.post(`/tickets/${demoTicket}/close`)).body.status, "closed");
  assert.equal((await demo.post(`/tickets/${demoTicket}/replies`, { body: "one more" })).status, 409);
});

// ── AI helper (offline by default) ──
test("TC-24 the offline helper answers through the API, with no internet", async () => {
  const { status, body } = await demo.post("/chat", { messages: [{ role: "user", text: "How many points is a glass bottle?" }] });
  assert.equal(status, 200);
  assert.equal(body.reply, "A Glass Bottle earns 9 points.");
});

test("TC-25 the helper refuses an empty question", async () => {
  assert.equal((await guest.post("/chat", { messages: [] })).status, 400);
});

// ── General ──
test("TC-26 health reports offline AI mode; unknown paths get a 404", async () => {
  assert.equal((await guest.get("/health")).body.aiMode, "offline");
  assert.equal((await guest.get("/does-not-exist")).status, 404);
});
