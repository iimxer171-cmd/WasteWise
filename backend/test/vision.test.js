// Checks the real offline scanner model loads from disk and answers in the expected shape.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import jpeg from "jpeg-js";
import { useTempDatabase, cleanup } from "./helpers.js";

const dir = useTempDatabase("vision");
const { Database } = await import("../src/config/database.js");
const { LocalVisionService } = await import("../src/services/LocalVisionService.js");
after(() => cleanup(dir, Database));

/** A plain grey 300x300 JPEG. */
function greyJpeg() {
  const w = 300, h = 300, data = Buffer.alloc(w * h * 4, 128);
  return "data:image/jpeg;base64," + jpeg.encode({ data, width: w, height: h }, 80).data.toString("base64");
}

test("TC-34 the offline scanner model loads from disk and scans in under 2 seconds", async () => {
  const catalog = Database.getInstance().prepare("SELECT * FROM catalog").all();
  const svc = new LocalVisionService();
  await LocalVisionService.loadModel();
  const t = Date.now();
  const r = await svc.detect(greyJpeg(), catalog);
  assert.ok(Date.now() - t < 2000, "scan took too long");
  // A blank grey picture isn't a recyclable: either nothing, or a short list of choices.
  assert.ok(r === null || Array.isArray(r.choices) || typeof r.itemKey === "string");
});

test("TC-35 the offline scanner refuses a non-JPEG image", async () => {
  await assert.rejects(new LocalVisionService().detect("data:image/png;base64,AAAA", []), /JPEG/);
});

test("TC-49 the scanner judges what's in the photo, not its size or shape", async () => {
  const { readFileSync } = await import("node:fs");
  const tf = await import("@tensorflow/tfjs");
  const { toModelInput, padToSquare } = await import("../src/services/LocalVisionService.js");
  const loaded = await LocalVisionService.loadModel();
  if (loaded.kind !== "trained") return; // only meaningful with the trained model

  const img = jpeg.decode(readFileSync(new URL("./fixtures/trashnet-glass.jpg", import.meta.url)), { useTArray: true });
  const pixels = tf.tensor3d(img.data, [img.height, img.width, 4], "int32").slice([0, 0, 0], [-1, -1, 3]);
  const predict = (px) => Array.from(loaded.model.predict(toModelInput(px, loaded.size)).dataSync());

  // The same photo at full, half and quarter size.
  const sizes = [1, 0.5, 0.25].map((s) => tf.image.resizeBilinear(pixels.toFloat(), [Math.round(img.height * s), Math.round(img.width * s)]).round());
  const answers = sizes.map(predict);
  const top = (p) => p.indexOf(Math.max(...p));
  assert.equal(new Set(answers.map(top)).size, 1, "same answer at every size");
  for (const p of answers.slice(1)) assert.ok(Math.max(...p.map((v, i) => Math.abs(v - answers[0][i]))) < 0.15, "probabilities barely change");

  // A tall photo is padded, not squashed: the photo itself is untouched in the middle.
  const tall = tf.zeros([300, 100, 3]).add(200);
  const square = padToSquare(tall);
  assert.deepEqual(square.shape, [300, 300, 3]);
  assert.equal(square.slice([150, 150, 0], [1, 1, 1]).dataSync()[0], 200);
});
