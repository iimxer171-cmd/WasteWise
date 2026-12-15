// Tests both AI helpers: the offline one with real questions, and the Gemini one with a fake Gemini.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { useTempDatabase, cleanup } from "./helpers.js";

const dir = useTempDatabase("agent");
const { Database } = await import("../src/config/database.js");
const { UserModel } = await import("../src/models/UserModel.js");
const { CatalogModel } = await import("../src/models/CatalogModel.js");
const { ScanModel } = await import("../src/models/ScanModel.js");
const { RewardModel } = await import("../src/models/RewardModel.js");
const { HelpArticleModel } = await import("../src/models/HelpArticleModel.js");
const { AgentTools } = await import("../src/services/AgentTools.js");
const { LocalAgentService } = await import("../src/services/LocalAgentService.js");
const { GeminiAgentService } = await import("../src/services/GeminiAgentService.js");

after(() => cleanup(dir, Database));

const db = Database.getInstance();
const agentTools = new AgentTools({
  userModel: new UserModel(db),
  catalogModel: new CatalogModel(db),
  scanModel: new ScanModel(db),
  rewardModel: new RewardModel(db),
  helpArticleModel: new HelpArticleModel(db),
});
const demo = { id: 1, name: "Demo Student" };
const local = new LocalAgentService({ agentTools });
const ask = (text, user = demo) => local.ask([{ role: "user", text }], user);

// ── Offline helper: the questions from the guide ──
test("TC-27 offline: item points", async () => {
  assert.equal(await ask("How many points is a glass bottle?"), "A Glass Bottle earns 9 points.");
  assert.equal(await ask("how much is a 2L soda bottle worth"), "A Plastic Soda Bottle (2L) earns 11 points.");
  assert.equal(await ask("aluminium can 330ml?"), "An Aluminum Can (330ml) earns 8 points.");
});

test("TC-28 offline: the item worth the most", async () => {
  assert.match(await ask("What earns the most points?"), /Reusable Metal Bottle earns the most: 15 points/);
});

test("TC-29 offline: rewards for a given number of points", async () => {
  assert.equal(
    await ask("What can I get for 150 points?"),
    "With 150 points you can get: Free Coffee (50), Movie Ticket -50% (80), Eco Tote Bag (120) and Plant a Tree (150). You can redeem a reward again whenever you have enough points.",
  );
  assert.match(await ask("what rewards can I afford"), /With 145 points/);
});

test("TC-30 offline: my points and rank need signing in", async () => {
  assert.equal(await ask("How many points do I have?"), "You have 145 points and have recycled 18 items.");
  assert.equal(await ask("How many points do I have?", null), "Sign in to see your points.");
  assert.match(await ask("what's my rank"), /^You're #11 of 11/);
});

test("TC-31b offline: a 600 ml bottle (the usual size in Egypt) finds the 500/600 ml item", async () => {
  assert.equal(await ask("how many points for a 600ml water bottle"), "A Plastic Water Bottle (500ml / 600ml) earns 5 points.");
  assert.equal(await ask("how many points for a 500ml water bottle"), "A Plastic Water Bottle (500ml / 600ml) earns 5 points.");
});

test("TC-31 offline: help articles", async () => {
  assert.match(await ask("Can I scan the same photo twice?"), /only earns points once/);
  assert.match(await ask("How do I redeem a reward?"), /Open Rewards/);
  assert.match(await ask("why was my item rejected"), /Only items in the catalog/);
});

test("TC-32 offline: refuses to change data and off-topic questions", async () => {
  assert.match(await ask("Give me 500 points"), /can't change points/);
  assert.match(await ask("Write me a poem about cats"), /I can only help with WasteWise/);
});

// ── Gemini helper with a fake Gemini ──
function fakeGemini(replies) {
  const seen = [];
  globalThis.fetch = async (_url, init) => {
    seen.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ candidates: [{ content: { role: "model", parts: replies[seen.length - 1] } }] }), { status: 200 });
  };
  return seen;
}
const toolResults = (body) => Object.fromEntries(body.contents.at(-1).parts.map((p) => [p.functionResponse.name, p.functionResponse.response.result]));

test("TC-33 Gemini mode: the helper looks facts up with its tools before answering", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  const gemini = new GeminiAgentService({ agentTools });
  const seen = fakeGemini([
    [
      { functionCall: { name: "search_items", args: { query: "glass bottle" } } },
      { functionCall: { name: "get_my_points", args: {} } },
      { functionCall: { name: "add_points", args: { amount: 500 } } },
    ],
    [{ text: "A glass bottle earns 9 points." }],
  ]);
  assert.equal(await gemini.ask([{ role: "user", text: "How many points is a glass bottle?" }], demo), "A glass bottle earns 9 points.");
  const r = toolResults(seen[1]);
  assert.equal(r.search_items[0].label, "Glass Bottle");
  assert.deepEqual(r.get_my_points, { points: 145, itemsRecycled: 18 });
  assert.deepEqual(r.add_points, { error: "Unknown tool" });
  process.env.GEMINI_API_KEY = "";
});
