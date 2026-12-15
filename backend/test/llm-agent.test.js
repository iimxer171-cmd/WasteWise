// Tests the offline language-model helper with a fake llama-server (no model download needed).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { useTempDatabase, cleanup } from "./helpers.js";

const dir = useTempDatabase("llm");
const { Database } = await import("../src/config/database.js");
const { UserModel } = await import("../src/models/UserModel.js");
const { CatalogModel } = await import("../src/models/CatalogModel.js");
const { ScanModel } = await import("../src/models/ScanModel.js");
const { RewardModel } = await import("../src/models/RewardModel.js");
const { HelpArticleModel } = await import("../src/models/HelpArticleModel.js");
const { AgentTools } = await import("../src/services/AgentTools.js");
const { LlmAgentService } = await import("../src/services/LlmAgentService.js");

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
const fallback = { ask: async () => "rule-based answer" };

/** A fake llama-server: records each request and answers with `content` (or fails). */
function fakeServer(content, { fail = false } = {}) {
  const requests = [];
  const fetchImpl = async (url, init) => {
    requests.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    if (fail) throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } });
    return new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content } }] }), { status: 200 });
  };
  return { requests, fetchImpl };
}

test("TC-50 offline model: answers with the model's reply, grounded in live facts", async () => {
  const fake = fakeServer("<think></think>A **Glass Bottle** earns 9 points.");
  const agent = new LlmAgentService({ agentTools, url: "http://model.test/", fallback, fetchImpl: fake.fetchImpl });
  const reply = await agent.ask([{ role: "user", text: "How much is a glass bottle?" }], demo);
  assert.equal(reply, "A Glass Bottle earns 9 points."); // thinking tags and markdown removed

  const { url, body } = fake.requests[0];
  assert.equal(url, "http://model.test/v1/chat/completions");
  assert.equal(body.chat_template_kwargs.enable_thinking, false);
  const system = body.messages[0].content;
  assert.equal(body.messages[0].role, "system");
  assert.match(system, /Use ONLY the FACTS/);
  assert.match(system, /Glass Bottle \(glass\): 9 points/); // the catalog, from the database
  assert.match(system, /Points: 145\. Items recycled: 18\./); // the signed-in user's real balance
  assert.match(system, /Leaderboard place: #\d+ of \d+/);
  assert.deepEqual(body.messages.at(-1), { role: "user", content: "How much is a glass bottle?" });
});

test("TC-51 offline model: guests get no personal facts", async () => {
  const fake = fakeServer("Sign in to see your points.");
  const agent = new LlmAgentService({ agentTools, url: "http://model.test", fallback, fetchImpl: fake.fetchImpl });
  await agent.ask([{ role: "user", text: "How many points do I have?" }], null);
  const system = fake.requests[0].body.messages[0].content;
  assert.match(system, /Not signed in/);
  assert.doesNotMatch(system, /Points: \d+/);
});

test("TC-52 offline model: falls back to the rule-based helper when the model isn't running", async () => {
  const fake = fakeServer("", { fail: true });
  const agent = new LlmAgentService({ agentTools, url: "http://model.test", fallback, fetchImpl: fake.fetchImpl });
  assert.equal(await agent.ask([{ role: "user", text: "hi" }], demo), "rule-based answer");
  // It doesn't wait on a dead model again for every question.
  assert.equal(await agent.ask([{ role: "user", text: "hi again" }], demo), "rule-based answer");
  assert.equal(fake.requests.length, 1);
  // An empty model reply also falls back.
  const empty = new LlmAgentService({ agentTools, url: "http://model.test", fallback, fetchImpl: fakeServer("  ").fetchImpl });
  assert.equal(await empty.ask([{ role: "user", text: "hi" }], demo), "rule-based answer");
});
