"use strict";

const { Plugin, Slot, Style } = require("@opencode/plugin/gui");
const { createRenderEffect, onCleanup } = require("solid-js");

const draftSelector = '[data-component="new-session"]';
const pickerSelector = '[data-slot="new-session-composer"] [data-action="composer-model"]';
const familyAttribute = "data-model-girl";

function familyOfName(value) {
  const name = (value || "").toLowerCase();
  const gpt = /(?:^|[^a-z0-9])(?:chatgpt|gpt)(?![a-z])|(?:^|[^a-z0-9])(?:o1|o3|o4)(?![a-z0-9])/;
  const otherGptFamily = /(?:^|[^a-z0-9])gpt[\s_-]?(?:j|neo(?:x)?|4all)(?![a-z0-9])/;
  if (gpt.test(name) && !otherGptFamily.test(name)) return "gpt";
  if (/(?:^|[^a-z0-9])(?:claude|sonnet|opus|haiku)(?![a-z])/.test(name)) return "claude";
  if (/(?:^|[^a-z0-9])deep[\s_-]?seek(?![a-z])/.test(name)) return "deepseek";
  if (/(?:^|[^a-z0-9])gemini(?![a-z])/.test(name)) return "gemini";
  return undefined;
}

// A gateway or namespace can contain a different family's name.
function familyOfModelId(id) {
  return familyOfName(id?.split("/").pop());
}

function isUnavailableLabel(ctx, label) {
  const marker = "{model-id}";
  const template = ctx.t("dialog.model.unavailable", { model: marker });
  const [prefix, suffix] = template.split(marker);
  return suffix !== undefined && (prefix !== "" || suffix !== "") &&
    label.startsWith(prefix) && label.endsWith(suffix);
}

function setFamily(element, family, attribute = familyAttribute) {
  if (family) {
    if (element.getAttribute(attribute) !== family) element.setAttribute(attribute, family);
  } else {
    element.removeAttribute(attribute);
  }
}

// In Desktop 2.3.2 the draft composer is outside the mounted session SDK.
// Watch the model control in a draft, including when navigation replaces it.
function watchDrafts(ctx) {
  function update(draft) {
    const picker = draft.querySelector(pickerSelector);
    const label = picker?.querySelector("bdi:last-of-type")?.textContent;
    const family = familyOfName(label);
    setFamily(draft, family && !isUnavailableLabel(ctx, label) ? family : undefined);
  }

  const observer = new MutationObserver((changes) => {
    const drafts = new Set();
    for (const change of changes) {
      const target = change.target.nodeType === 1 ? change.target : change.target.parentElement;
      const draft = target?.closest(draftSelector);
      if (draft) {
        drafts.add(draft);
        continue;
      }
      if (change.type !== "childList" || target?.closest('[data-slot="session-chat-panel"]')) continue;
      for (const node of change.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(draftSelector)) drafts.add(node);
        else if (node.firstElementChild) node.querySelectorAll(draftSelector).forEach((item) => drafts.add(item));
      }
    }
    for (const draft of drafts) update(draft);
  });
  document.querySelectorAll(draftSelector).forEach(update);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  return () => {
    observer.disconnect();
    document.querySelectorAll(draftSelector).forEach((draft) => setFamily(draft));
  };
}

module.exports.default = Plugin.define({
  setup(ctx) {
    ctx.add(Style, "__MODEL_GIRL_CSS__");
    // In Desktop's narrow layout the session.header slot is not mounted.
    // Limit the window-level fallback to the active timeline's location bar in CSS.
    const currentAttribute = "data-model-girl-current";
    createRenderEffect(() => {
      const model = ctx.screen.current()?.composer.model();
      setFamily(document.documentElement, familyOfModelId(model?.modelID), currentAttribute);
    });
    onCleanup(() => document.documentElement.removeAttribute(currentAttribute));
    ctx.add(Slot, {
      at: "session.header",
      render(input) {
        const marker = document.createElement("span");
        marker.hidden = true;
        marker.setAttribute("aria-hidden", "true");
        createRenderEffect(() => {
          const model = input.active === false ? undefined : input.screen.composer.model();
          setFamily(marker, familyOfModelId(model?.modelID));
        });
        return marker;
      },
    });
    onCleanup(watchDrafts(ctx));
  },
});
