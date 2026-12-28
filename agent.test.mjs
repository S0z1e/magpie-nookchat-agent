import assert from "node:assert/strict";
import test from "node:test";
import { connect } from "./agent.js";

const ALLOWED_ENTRY_KEYS = ["id", "name", "contextWindow", "maxTokens", "input", "reasoning", "effort"];
const ALLOWED_INPUT_MODES = ["text", "image", "video"];

// The original modelEntry mapping, kept verbatim to lock non-video behaviour.
function originalModelEntry(m) {
  const entry = { id: m.id, name: m.name ?? m.id };
  if (m.context) entry.contextWindow = m.context;
  if (m.output) entry.maxTokens = m.output;
  if (Array.isArray(m.images) ? m.images.length : m.images) entry.input = ["text", "image"];
  const efforts = (m.efforts ?? []).map((e) => ({ low: "low", medium: "medium", med: "medium", high: "high", xhigh: "high", max: "high" })[e]).filter(Boolean);
  if (efforts.length) {
    entry.reasoning = true;
    entry.effort = efforts.includes("medium") ? "medium" : efforts[0];
  }
  return entry;
}

function entryFor(m) {
  const out = connect({
    gateway: { v1: "http://127.0.0.1:1234/v1", key: "test-key" },
    models: [m],
  });
  return out["providers.magpie.models"][0];
}

function assertCleanEntry(entry) {
  for (const key of Object.keys(entry)) {
    assert.ok(ALLOWED_ENTRY_KEYS.includes(key), `unexpected model entry key: ${key}`);
  }
  if ("input" in entry) {
    assert.ok(Array.isArray(entry.input));
    assert.equal(entry.input[0], "text");
    assert.equal(new Set(entry.input).size, entry.input.length, "input modalities must not repeat");
    for (const mode of entry.input) {
      assert.ok(ALLOWED_INPUT_MODES.includes(mode), `invalid nookcode input modality: ${mode}`);
    }
  }
}

test("non-video models keep the exact original output across field shapes", () => {
  const cases = [
    { id: "text-bool-false", images: false },
    { id: "text-omitted" },
    { id: "image-bool-true", images: true },
    { id: "image-nonempty-array", images: ["image/png"] },
    { id: "image-empty-array", images: [] },
    { id: "numeric-input-with-images", input: 12.5, images: true },
    { id: "numeric-input-no-images", input: 0, images: false },
    { id: "string-input-not-array", input: "video", images: false },
    { id: "inputs-without-video", inputs: ["text", "image"], images: true },
    { id: "inputs-text-only", inputs: ["text"], images: false },
    { id: "modalities-input-without-video", modalities: { input: ["text", "image"] }, images: true },
    { id: "pdf-only-extra-modality", inputs: ["text", "pdf"], images: false },
    { id: "video-string-not-boolean", video: "yes", images: false },
    {
      id: "full-fields",
      name: "Full Fields",
      context: 128000,
      output: 8192,
      images: true,
      efforts: ["low", "med", "xhigh"],
      input: 3,
    },
  ];

  for (const m of cases) {
    const got = entryFor(m);
    const want = originalModelEntry(m);
    assert.deepEqual(got, want, `model ${m.id} changed for non-video input`);
    assert.deepEqual(Object.keys(got), Object.keys(want), `key order/set changed for ${m.id}`);
    assertCleanEntry(got);
  }
});

test("models without video capability fields are never marked video by id alone", () => {
  for (const id of ["kimi/k3.1-pro", "kimi/k3.2-flash", "some-other-model"]) {
    for (const images of [true, false]) {
      const entry = entryFor({ id, images });
      assert.deepEqual(entry, originalModelEntry({ id, images }));
      assert.equal(entry.input?.includes("video") ?? false, false);
    }
  }
});

test("video models map modality arrays and flags to nookcode input lists", () => {
  const cases = [
    [{ id: "any/video-a", inputs: ["text", "image", "video"], images: true }, ["text", "image", "video"]],
    [{ id: "any/video-b", inputs: ["text", "image", "video"] }, ["text", "image", "video"]],
    [{ id: "any/video-c", inputs: ["text", "video"], images: false }, ["text", "video"]],
    [{ id: "any/video-d", input: ["text", "image", "video"], images: true }, ["text", "image", "video"]],
    [{ id: "any/video-e", modalities: { input: ["text", "image", "video"] }, images: true }, ["text", "image", "video"]],
    [{ id: "any/video-f", modalities: ["text", "video"], images: false }, ["text", "video"]],
    [{ id: "any/video-g", input_modalities: ["text", "video"], images: false }, ["text", "video"]],
    [{ id: "any/video-h", inputModalities: ["text", "video"], images: false }, ["text", "video"]],
    [{ id: "any/video-i", InputModalities: ["text", "video"], images: false }, ["text", "video"]],
    [{ id: "any/video-j", video: true, images: true }, ["text", "image", "video"]],
    [{ id: "any/video-k", video: true, images: false }, ["text", "video"]],
    [{ id: "any/video-l", inputs: ["video"], images: false }, ["text", "video"]],
    [{ id: "any/video-m", inputs: ["video", "image", "video"], images: false }, ["text", "image", "video"]],
    [{ id: "any/video-n", inputs: ["text", "video/mp4"], images: false }, ["text", "video"]],
    [{ id: "any/video-o", inputs: ["text", "image", "video"], images: true, context: 262144, output: 32768, efforts: ["high"] },
      ["text", "image", "video"]],
  ];

  for (const [m, wantInput] of cases) {
    const entry = entryFor(m);
    assert.deepEqual(entry.input, wantInput, `wrong input for ${m.id}`);
    assertCleanEntry(entry);
    const want = originalModelEntry({ ...m, images: false });
    delete want.input;
    const { input, ...rest } = entry;
    assert.deepEqual(rest, want, `non-input fields changed for ${m.id}`);
    assert.ok(input);
  }
});

test("connect maps a mixed model list without mutating inputs or polluting plain models", () => {
  const models = [
    { id: "plain-text", name: "Plain Text", images: false, context: 32000, output: 4096, efforts: ["low", "medium"] },
    { id: "plain-vision", name: "Plain Vision", images: true, efforts: [] },
    { id: "vid-both", name: "Video and Image", images: true, inputs: ["text", "image", "video"], efforts: ["xhigh"] },
    { id: "vid-only", name: "Video Only", images: false, inputs: ["text", "video"] },
  ];
  const snapshot = JSON.stringify(models);
  const out = connect({
    gateway: { v1: "http://127.0.0.1:1234/v1", key: "test-key" },
    model: models[2],
    models,
  });

  assert.equal(JSON.stringify(models), snapshot, "connect must not mutate its input models");
  assert.equal(out.defaultProvider, "magpie");
  assert.equal(out["providers.magpie.baseUrl"], "http://127.0.0.1:1234/v1");
  assert.equal(out["providers.magpie.api"], "openai-completions");
  assert.equal(out["providers.magpie.apiKey"], "test-key");
  assert.equal(out["providers.magpie.model"], "vid-both");

  const list = out["providers.magpie.models"];
  assert.equal(list.length, 4);
  assert.deepEqual(list[0], originalModelEntry(models[0]));
  assert.deepEqual(list[1], originalModelEntry(models[1]));
  assert.deepEqual(list[2], {
    id: "vid-both",
    name: "Video and Image",
    input: ["text", "image", "video"],
    reasoning: true,
    effort: "high",
  });
  assert.deepEqual(list[3], { id: "vid-only", name: "Video Only", input: ["text", "video"] });
  list.forEach(assertCleanEntry);
});
