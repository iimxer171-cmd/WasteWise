// Tests the scanner's second opinion: the trained material model + the vision-language model (Qwen3-VL).
// The vision model is replaced by a fake server, so these tests need no model files and no graphics card.
import { test } from "node:test";
import assert from "node:assert/strict";
import jpeg from "jpeg-js";

const { combineWithVision, visionJpeg, HybridVisionService, SCANNER_SURE, VISION_PROMPT } = await import("../src/services/HybridVisionService.js");

const classes = ["cardboard", "glass", "metal", "paper", "plastic", "trash"];
const itemMap = {
  cardboard: ["paper"], glass: ["glass-bottle"], metal: ["aluminum-can-small", "aluminum-can-large", "tin-can", "metal-bottle"],
  paper: ["paper"], plastic: ["water-bottle-medium", "water-bottle-large", "water-bottle-small", "soda-bottle-2l", "plastic-container", "plastic-bag"],
  trash: [],
};
const valid = new Set(Object.values(itemMap).flat());
const catalog = [...valid].map((k) => ({ item_key: k, length_cm: 10, volume_ml: 100 }));
const probsOf = (o) => classes.map((c) => o[c] ?? 0);
const FURY = probsOf({ glass: 0.98, plastic: 0.02 }); // what the trained model says about the Fury bottle

/** A fake llama-server: records what it was sent and answers with `word` (logprob → confidence). */
function fakeServer(word, { ok = true, logprob = Math.log(0.93), fail = false } = {}) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    if (fail) throw new Error("connection refused");
    return { ok, json: async () => ({ choices: [{ message: { content: word }, logprobs: { content: [{ token: word, logprob }] } }] }) };
  };
  return { fetch, calls };
}
const fakeLocal = (probs) => ({
  analyze: async () => ({ probs, classes, itemMap, image: { width: 640, height: 480, data: new Uint8Array(640 * 480 * 4).fill(128) } }),
  detect: async () => ({ choices: ["paper"], guess: "mobilenet", confidence: 0.5 }),
});

test("TC-61 vision: when the trained model is at least 99% sure, its answer stands and the vision model isn't asked", async () => {
  const sure = probsOf({ metal: 0.995, glass: 0.005 });
  assert.equal(combineWithVision({ probs: sure, classes, itemMap }, { material: "plastic", confidence: 0.9 }, valid).guess, "metal");
  const server = fakeServer("plastic");
  const r = await new HybridVisionService({ local: fakeLocal(sure), url: "http://vlm", fetch: server.fetch }).detect("data:image/jpeg;base64,x", catalog);
  assert.equal(server.calls.length, 0);
  assert.equal(r.guess, "metal");
  assert.equal(r.checkedBy, "scanner");
  assert.ok(SCANNER_SURE >= 0.99);
});

test("TC-62 vision: the Fury case: trained model says 98% glass, vision model reads plastic → plastic items first, glass still offered", async () => {
  const server = fakeServer("plastic");
  const r = await new HybridVisionService({ local: fakeLocal(FURY), url: "http://vlm", fetch: server.fetch }).detect("data:image/jpeg;base64,x", catalog);
  assert.equal(r.guess, "plastic");
  assert.equal(r.checkedBy, "vision");
  assert.equal(r.confidence, 0.93);
  assert.deepEqual(r.choices.slice(0, 6), itemMap.plastic);
  assert.ok(r.choices.includes("glass-bottle"), "the trained model's guess is still offered");
  assert.ok(!("itemKey" in r), "never awards by itself: the user confirms");
  // What was sent: the photo (shrunk) and the measured prompt, no hidden reasoning.
  const body = server.calls[0].body;
  assert.equal(server.calls[0].url, "http://vlm/v1/chat/completions");
  assert.match(body.messages[0].content[0].image_url.url, /^data:image\/jpeg;base64,/);
  assert.equal(body.messages[0].content[1].text, VISION_PROMPT);
  assert.equal(body.temperature, 0);
  assert.equal(body.chat_template_kwargs.enable_thinking, false);
});

test("TC-63 vision: if the vision model is off, fails or can't take photos, the trained model's answer is used", async () => {
  for (const server of [fakeServer("plastic", { fail: true }), fakeServer("plastic", { ok: false }), fakeServer("I am not sure")]) {
    const r = await new HybridVisionService({ local: fakeLocal(FURY), url: "http://vlm", fetch: server.fetch }).detect("data:image/jpeg;base64,x", catalog);
    assert.equal(r.guess, "glass");
    assert.equal(r.checkedBy, "scanner");
  }
  const off = await new HybridVisionService({ local: fakeLocal(FURY), url: null }).detect("data:image/jpeg;base64,x", catalog);
  assert.equal(off.guess, "glass");
});

test("TC-64 vision: 'trash' from the vision model means not recyclable (the user may still pick from the full list)", async () => {
  const r = await new HybridVisionService({ local: fakeLocal(FURY), url: "http://vlm", fetch: fakeServer("trash").fetch }).detect("data:image/jpeg;base64,x", catalog);
  assert.equal(r, null);
});

test("TC-65 vision: a generic (non-material) scanner model is used unchanged", async () => {
  const local = { analyze: async () => null, detect: async () => ({ choices: ["paper"], guess: "carton", confidence: 0.4 }) };
  const r = await new HybridVisionService({ local, url: "http://vlm", fetch: fakeServer("plastic").fetch }).detect("data:image/jpeg;base64,x", catalog);
  assert.equal(r.guess, "carton");
});

test("TC-66 vision: photos are shrunk to at most 512 px before the vision model sees them", () => {
  const big = { width: 2000, height: 1000, data: new Uint8Array(2000 * 1000 * 4).fill(200) };
  const out = jpeg.decode(Buffer.from(visionJpeg(big).split(",")[1], "base64"));
  assert.deepEqual([out.width, out.height], [512, 256]);
  const small = { width: 300, height: 200, data: new Uint8Array(300 * 200 * 4).fill(50) };
  const out2 = jpeg.decode(Buffer.from(visionJpeg(small).split(",")[1], "base64"));
  assert.deepEqual([out2.width, out2.height], [300, 200], "small photos are not enlarged");
});
