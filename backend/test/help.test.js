// Help Center: the article API, the AI helper answering from articles (fake model), and ticket article links.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { useTempDatabase, startApp, client, cleanup } from "./helpers.js";

const dir = useTempDatabase("help");
const { createApp } = await import("../src/app.js");
const { Database } = await import("../src/config/database.js");
const { AgentTools } = await import("../src/services/AgentTools.js");
const { LlmAgentService } = await import("../src/services/LlmAgentService.js");
const { LocalAgentService } = await import("../src/services/LocalAgentService.js");
const { UserModel } = await import("../src/models/UserModel.js");
const { CatalogModel } = await import("../src/models/CatalogModel.js");
const { ScanModel } = await import("../src/models/ScanModel.js");
const { RewardModel } = await import("../src/models/RewardModel.js");
const { HelpArticleModel } = await import("../src/models/HelpArticleModel.js");

let server, base, guest;
before(async () => {
  ({ server, base } = await startApp(createApp));
  guest = client(base);
});
after(async () => {
  await new Promise((r) => server.close(r));
  cleanup(dir, Database);
});

const db = () => Database.getInstance();
const tools = () =>
  new AgentTools({
    userModel: new UserModel(db()),
    catalogModel: new CatalogModel(db()),
    scanModel: new ScanModel(db()),
    rewardModel: new RewardModel(db()),
    helpArticleModel: new HelpArticleModel(db()),
  });

/** A fake llama-server that always answers `content` and records the prompt it was sent. */
function fakeModel(content) {
  const prompts = [];
  return {
    prompts,
    fetchImpl: async (_url, init) => {
      prompts.push(JSON.parse(init.body).messages[0].content);
      return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
    },
  };
}

test("TC-53 Help Center lists 24 articles in 6 topics, and serves each article", async () => {
  const r = await guest.get("/help");
  assert.equal(r.status, 200);
  assert.equal(r.body.categories.length, 6);
  assert.equal(r.body.articles.length, 24);
  assert.ok(r.body.articles.every((a) => a.slug && a.title && a.summary && r.body.categories.some((c) => c.key === a.category)));

  const a = await guest.get("/help/how-to-scan");
  assert.equal(a.status, 200);
  assert.equal(a.body.title, "How do I scan an item?");
  assert.equal(a.body.categoryTitle, "Scanning items");
  assert.match(a.body.body, /Tips for a good scan/);
  assert.ok(a.body.related.length > 0 && a.body.related.every((r) => r.category === "scanning" && r.slug !== "how-to-scan"));

  assert.equal((await guest.get("/help/no-such-article")).status, 404);
});

test("TC-54 the AI helper gets the full text of the matching articles", async () => {
  const fake = fakeModel("Allow the camera in your browser.\nSOURCE: camera-not-working");
  const agent = new LlmAgentService({ agentTools: tools(), url: "http://model.test", fetchImpl: fake.fetchImpl });
  const out = await agent.answer([{ role: "user", text: "My camera isn't working" }], null);
  assert.equal(out.reply, "Allow the camera in your browser.");
  assert.deepEqual(out.sources, [{ slug: "camera-not-working", title: "The camera doesn't work. What can I do?" }]);
  const prompt = fake.prompts[0];
  assert.match(prompt, /\[camera-not-working\] The camera doesn't work/); // the article list
  assert.match(prompt, /FULL TEXT OF THE ARTICLES THAT MATCH THIS QUESTION:\n\[camera-not-working\]/); // its full text, first
  assert.match(prompt, /Close other apps that use the camera/);
});

test("TC-55 article citations: inline tags, unknown ids and unrelated citations are handled", async () => {
  const ask = async (content, text) =>
    new LlmAgentService({ agentTools: tools(), url: "http://model.test", fetchImpl: fakeModel(content).fetchImpl }).answer([{ role: "user", text }], null);

  // At the end of the sentence, with brackets: still parsed, and removed from the text.
  let out = await ask("Open Rewards and press Redeem.SOURCE: [redeem-reward]", "how do i get my reward code");
  assert.equal(out.reply, "Open Rewards and press Redeem.");
  assert.deepEqual(out.sources.map((s) => s.slug), ["redeem-reward"]);

  // An id that doesn't exist and has nothing to do with the question → the best search result instead.
  out = await ask("Allow the camera.\nSOURCE: made-up-article", "My camera isn't working");
  assert.deepEqual(out.sources.map((s) => s.slug), ["camera-not-working"]);

  // No SOURCE line → no link.
  out = await ask("You have 145 points.", "How many points do I have?");
  assert.deepEqual(out.sources, []);
});

test("TC-56 the rule-based helper names its article; /api/chat returns sources", async () => {
  const local = new LocalAgentService({ agentTools: tools() });
  const out = await local.answer([{ role: "user", text: "Can I scan the same photo twice?" }], null);
  assert.match(out.reply, /only earns points once/);
  assert.deepEqual(out.sources.map((s) => s.slug), ["same-photo-twice"]);

  const r = await guest.post("/chat", { messages: [{ role: "user", text: "Can I scan the same photo twice?" }] });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.sources.map((s) => s.slug), ["same-photo-twice"]);
});

test("TC-58 phone access is off by default; when on, the page gets this computer's network addresses", async () => {
  const off = await guest.get("/network");
  assert.equal(off.status, 200);
  assert.equal(off.body.phoneAccess, false);
  assert.deepEqual(off.body.urls, []);

  const saved = process.env.HOST;
  process.env.HOST = "0.0.0.0"; // what start-for-phones.bat sets
  try {
    const on = await guest.get("/network");
    assert.equal(on.body.phoneAccess, true);
    for (const u of on.body.urls) {
      assert.match(u.url, /^http:\/\/\d+\.\d+\.\d+\.\d+:\d+$/);
      assert.doesNotMatch(u.url, /\/\/(127\.|169\.254\.)/); // never loopback or "no network" addresses
    }
  } finally {
    if (saved === undefined) delete process.env.HOST;
    else process.env.HOST = saved;
  }
});

test("TC-59 the site can be added to a phone's home screen (manifest and icons are served)", async () => {
  const root = base.replace(/\/api$/, "");
  const manifest = await fetch(`${root}/manifest.webmanifest`);
  if (manifest.status === 404) return; // website not built (frontend/dist missing): nothing to check
  assert.equal(manifest.status, 200);
  const m = JSON.parse(await manifest.text());
  assert.equal(m.short_name, "WasteWise");
  assert.equal(m.display, "standalone");
  for (const icon of m.icons) assert.equal((await fetch(root + icon.src)).status, 200, icon.src);
});

test("TC-57 a new ticket's instant answer links the full article", async () => {
  const r = await guest.post("/contact", {
    name: "Test Student",
    email: "student@example.com",
    subject: "Forgot my password",
    message: "I can't sign in to my account, the password doesn't work",
  });
  assert.equal(r.status, 201);
  assert.match(r.body.ticket.replies[0].body, /\/help\/cant-sign-in/);
});
