// Tests the scanner with a model exported by ml/train.py (a tiny fixture with the same input/output contract),
// and the rules that turn its probabilities into "award", "ask the user" or "not recyclable".
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import jpeg from "jpeg-js";
import { useTempDatabase, cleanup } from "./helpers.js";

const dir = useTempDatabase("trained");
process.env.SCANNER_MODEL_DIR = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "tiny_classifier");
const { Database } = await import("../src/config/database.js");
const { LocalVisionService, decideFromTrainedModel } = await import("../src/services/LocalVisionService.js");
after(() => cleanup(dir, Database));

/** A plain 120x120 JPEG of one grey level (0 = black, 255 = white). */
function greyJpeg(level) {
  const data = Buffer.alloc(120 * 120 * 4, level);
  return "data:image/jpeg;base64," + jpeg.encode({ data, width: 120, height: 120 }, 95).data.toString("base64");
}

const valid = new Set(["glass-bottle", "paper", "water-bottle-medium", "water-bottle-large"]);

test("TC-36 trained model: a confident item is awarded at once", () => {
  assert.deepEqual(decideFromTrainedModel([0.9, 0.05, 0.05], ["glass-bottle", "paper", "not_recyclable"], valid), { itemKey: "glass-bottle", confidence: 0.9 });
});

test("TC-37 trained model: an unsure result offers the likely items, best first", () => {
  const r = decideFromTrainedModel([0.45, 0.4, 0.1, 0.05], ["water-bottle-medium", "water-bottle-large", "paper", "not_recyclable"], valid);
  assert.deepEqual(r.choices, ["water-bottle-medium", "water-bottle-large", "paper"]);
  assert.equal(r.confidence, 0.45);
});

test("TC-38 trained model: 'not recyclable' is rejected, and never offered as a choice", () => {
  assert.equal(decideFromTrainedModel([0.1, 0.1, 0.8], ["glass-bottle", "paper", "not_recyclable"], valid), null);
  const r = decideFromTrainedModel([0.3, 0.2, 0.5], ["glass-bottle", "paper", "not_recyclable"], valid);
  assert.deepEqual(r.choices, ["glass-bottle", "paper"]);
});

// Material-level model (TrashNet): classes are materials, itemMap says which items each can be.
const materials = ["cardboard", "glass", "metal", "paper", "plastic", "trash"];
const itemMap = {
  cardboard: ["paper"], glass: ["glass-bottle"], paper: ["paper"], trash: [],
  metal: ["aluminum-can-small", "aluminum-can-large", "tin-can", "metal-bottle"],
  plastic: ["water-bottle-medium", "water-bottle-large", "water-bottle-small", "soda-bottle-2l", "plastic-container", "plastic-bag"],
};
const allItems = new Set(Object.values(itemMap).flat());

test("TC-40 material model: never awards by itself, even at 98% — the user confirms", () => {
  const r = decideFromTrainedModel([0.5, 0.02, 0.02, 0.48, 0.0, 0.0], materials, allItems, itemMap);
  assert.equal(r.itemKey, undefined, "no automatic award");
  assert.equal(r.guess, "cardboard");
  assert.equal(r.choices[0], "paper");
});

test("TC-41 material model: a sure 'plastic' still offers glass, its look-alike", () => {
  const r = decideFromTrainedModel([0.01, 0.01, 0.02, 0.01, 0.94, 0.01], materials, allItems, itemMap);
  assert.equal(r.guess, "plastic");
  assert.equal(r.confidence, 0.94);
  assert.deepEqual(r.choices, [...itemMap.plastic, "glass-bottle"]);
});

test("TC-42 material model: 'trash' means not recyclable; mixed results list materials by probability", () => {
  assert.equal(decideFromTrainedModel([0.05, 0.05, 0.05, 0.05, 0.1, 0.7], materials, allItems, itemMap), null);
  const r = decideFromTrainedModel([0.02, 0.45, 0.4, 0.03, 0.05, 0.05], materials, allItems, itemMap);
  assert.deepEqual(r.choices.slice(0, 5), ["glass-bottle", ...itemMap.metal]);
});

test("TC-43 the Fury case: a plastic bottle read as 88% glass still lets the user pick the 500 ml plastic bottle", () => {
  // The model's real output for the photo: glass 88%, plastic 6%, metal 5%.
  const r = decideFromTrainedModel([0.005, 0.88, 0.05, 0.005, 0.06, 0.0], materials, allItems, itemMap);
  assert.equal(r.itemKey, undefined, "must not award a glass bottle automatically");
  assert.equal(r.choices[0], "glass-bottle");
  assert.ok(r.choices.indexOf("water-bottle-medium") > 0 && r.choices.indexOf("water-bottle-medium") <= 2, "500 ml plastic bottle is near the top");
});

test("TC-39 the scanner loads a model exported from Python and uses it", async () => {
  assert.equal(LocalVisionService.modelKind(), "trained");
  const catalog = Database.getInstance().prepare("SELECT * FROM catalog").all();
  const svc = new LocalVisionService();
  // The fixture decides by brightness: white → glass bottle, black → paper, grey → unsure.
  const white = await svc.detect(greyJpeg(255), catalog);
  assert.equal(white.itemKey, "glass-bottle");
  assert.equal(white.lengthCm, 25, "length comes from the catalog");
  const black = await svc.detect(greyJpeg(0), catalog);
  assert.equal(black.itemKey, "paper");
  const grey = await svc.detect(greyJpeg(128), catalog);
  assert.deepEqual(grey.choices.sort(), ["glass-bottle", "paper"]);
});
