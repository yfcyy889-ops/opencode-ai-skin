"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const project = path.join(__dirname, "..");
const manifest = require("../package.json");
const bundle = new vm.Script(readFileSync(path.join(project, manifest.exports["./gui-experimental"]), "utf8"));
const flag = "data-model-girl";
const draftSelector = '[data-component="new-session"]';
const pickerSelector = '[data-slot="new-session-composer"] [data-action="composer-model"]';

function element() {
  const attrs = new Map();
  return {
    nodeType: 1,
    getAttribute: (key) => attrs.get(key) ?? null,
    setAttribute: (key, value) => attrs.set(key, value),
    removeAttribute: (key) => attrs.delete(key),
    closest: () => null,
  };
}

function draftWithModel(provider, model) {
  const draft = element();
  const label = { textContent: model };
  const picker = {
    textContent: provider + " / " + model,
    querySelector: (selector) => selector === "bdi:last-of-type" ? label : null,
  };
  draft.querySelector = (selector) => selector === pickerSelector ? picker : null;
  draft.matches = (selector) => selector === draftSelector;
  draft.closest = (selector) => draft.matches(selector) ? draft : null;
  return { draft, label };
}

function mount(drafts = [], unavailableTemplate = "{{model}} (unavailable)") {
  const body = element();
  const document = {
    body, documentElement: element(),
    createElement: element,
    querySelectorAll: (selector) => selector === draftSelector ? drafts : [],
  };
  const effects = [];
  const cleanups = [];
  const contributions = new Map();
  let observer;
  class MutationObserver {
    constructor(callback) {
      this.callback = callback;
      observer = this;
    }
    observe(root) { assert.equal(root, body); }
    disconnect() { this.disconnected = true; }
  }
  const modules = {
    "@opencode/plugin/gui": { Plugin: { define: (plugin) => plugin }, Style: "style", Slot: "slot" },
    "solid-js": {
      createRenderEffect(effect) { effects.push(effect); effect(); },
      onCleanup(cleanup) { cleanups.push(cleanup); },
    },
  };
  const module = { exports: {} };
  bundle.runInNewContext({
    module, document, MutationObserver,
    require(id) { assert.ok(Object.hasOwn(modules, id), id); return modules[id]; },
  });
  const current = { screen: undefined };
  const teardown = module.exports.default.setup({
    add: (key, item) => contributions.set(key, item),
    screen: { current: () => current.screen },
    t(key, values) {
      assert.equal(key, "dialog.model.unavailable");
      return unavailableTemplate.replace("{{model}}", values.model);
    },
  });
  if (typeof teardown === "function") cleanups.push(teardown);
  return {
    body, contributions, current, root: document.documentElement,
    get observer() { return observer; },
    update: () => effects.forEach((effect) => effect()),
    stop: () => cleanups.forEach((cleanup) => cleanup()),
  };
}

test("the built session slot follows the selected model across changes and inactive sessions", () => {
  const host = mount();
  const slot = host.contributions.get("slot");
  assert.equal(slot.at, "session.header");
  let model;
  const input = { active: true, screen: { composer: { model: () => model } } };
  const marker = slot.render(input);
  assert.equal(marker.hidden, true);
  assert.equal(marker.getAttribute(flag), null);
  for (const [id, family] of [
    ["openai/gpt-5.2", "gpt"],
    ["anthropic/claude-opus-4-5", "claude"],
    ["deepseek/deepseek-chat", "deepseek"],
    ["google/gemini-3-pro-preview", "gemini"],
    ["o3-mini", "gpt"],
    ["openai/gpt-oss-120b", "gpt"],
    ["openai/chatgpt-4o-latest", "gpt"],
    ["portrait-qa/gpt-visual-fixture", "gpt"],
    ["GPT4o", "gpt"],
    ["gateway/claude-proxy/qwen3", null],
    ["EleutherAI/gpt-j-6b", null],
    ["EleutherAI/gpt-neox-20b", null],
    ["nomic-ai/gpt4all-j", null],
    ["openai-compatible/qwen3", null],
    ["gateway/anthropic/claude-sonnet-4.5", "claude"],
  ]) {
    model = { providerID: "gateway", modelID: id };
    host.update();
    assert.equal(marker.getAttribute(flag), family, id);
  }
  input.active = false;
  host.update();
  assert.equal(marker.getAttribute(flag), null);
  input.active = true;
  host.update();
  assert.equal(marker.getAttribute(flag), "claude");
  model = undefined; // Child session or model catalog is loading.
  host.update();
  assert.equal(marker.getAttribute(flag), null);
});

test("drafts use the model bdi, follow text changes and navigation, and clear on unload", () => {
  const first = draftWithModel("OpenAI", "Claude Sonnet");
  const drafts = [first.draft];
  const host = mount(drafts);
  assert.equal(first.draft.getAttribute(flag), "claude");
  for (const [label, expected] of [["Gemini 3 Pro", "gemini"], ["Private model", null]]) {
    first.label.textContent = label;
    host.observer.callback([{ type: "characterData", target: { nodeType: 3, parentElement: first.draft } }]);
    assert.equal(first.draft.getAttribute(flag), expected);
  }
  const next = draftWithModel("Anthropic", "DeepSeek V4");
  drafts.splice(0, 1, next.draft);
  host.observer.callback([{ type: "childList", target: host.body, addedNodes: [next.draft] }]);
  assert.equal(next.draft.getAttribute(flag), "deepseek");
  host.stop();
  assert.equal(host.observer.disconnected, true);
  assert.equal(next.draft.getAttribute(flag), null);
});

test("a narrow session follows the routed screen without the header slot", () => {
  const host = mount();
  const attr = "data-model-girl-current";
  assert.equal(host.root.getAttribute(attr), null);
  for (const [modelID, expected] of [["gpt-5.2", "gpt"], ["some-alias", null], ["claude-opus", "claude"]]) {
    host.current.screen = { composer: { model: () => ({ modelID }) } };
    host.update();
    assert.equal(host.root.getAttribute(attr), expected);
  }
  host.stop();
  assert.equal(host.root.getAttribute(attr), null);
});

test("draft display names retain model information before a slash", () => {
  for (const [name, expected] of [
    ["Claude Sonnet / 高性能", "claude"],
    ["GPT-5.2 / 128K", "gpt"],
    ["DeepSeek V4/128K", "deepseek"],
    ["Qwen / 128K", null],
  ]) {
    const { draft } = draftWithModel("Claude gateway", name);
    mount([draft]);
    assert.equal(draft.getAttribute(flag), expected, name);
  }
});

test("drafts clear a previously selected portrait when the host reports the model unavailable", () => {
  for (const template of ["{{model}} (unavailable)", "{{model}}（不可用）", "Non disponibile: {{model}}"]) {
    const { draft, label } = draftWithModel("Gateway", "Claude Sonnet");
    const host = mount([draft], template);
    assert.equal(draft.getAttribute(flag), "claude");
    label.textContent = template.replace("{{model}}", "claude-opus-5-5");
    host.observer.callback([{ type: "characterData", target: { nodeType: 3, parentElement: draft } }]);
    assert.equal(draft.getAttribute(flag), null, label.textContent);
  }
});

test("the stylesheet embeds four transparent full-body WebP portraits", () => {
  const css = mount().contributions.get("style");
  const images = [...css.matchAll(/\[data-model-girl="([a-z]+)"\][^{}]*\{[^{}]*url\("data:image\/webp;base64,([A-Za-z0-9+/=]+)"\)/g)];
  assert.deepEqual(images.map((match) => match[1]).sort(), ["claude", "deepseek", "gemini", "gpt"]);
  for (const [, family, encoded] of images) {
    const actual = Buffer.from(encoded, "base64");
    const expected = readFileSync(path.join(project, "assets", "portraits", family + ".webp"));
    assert.ok(actual.equals(expected), family);
    assert.equal(actual.toString("ascii", 12, 16), "VP8X", family);
    assert.ok(actual[20] & 0x10, family + " alpha channel");
    assert.equal(actual.readUIntLE(24, 3) + 1, 384);
    assert.equal(actual.readUIntLE(27, 3) + 1, 800);
  }
});
