import { mkdir, readFile, writeFile } from "node:fs/promises";

const here = new URL("./", import.meta.url);
const read = (path, encoding) => readFile(new URL(path, here), encoding);
const [source, layout] = await Promise.all([
  read("src/gui.cjs", "utf8"),
  read("src/background.css", "utf8"),
]);
const artwork = await Promise.all(["claude", "gpt", "deepseek", "gemini"].map(async (family) => {
  const image = await read(`assets/portraits/${family}.webp`);
  if (image.toString("ascii", 0, 4) !== "RIFF" || image.toString("ascii", 8, 12) !== "WEBP") {
    throw new Error(`Invalid WebP for ${family}`);
  }
  const flag = `[data-model-girl="${family}"]`;
  // The header slot is unmounted in narrow windows. Their location bar appears
  // only while the timeline is the visible mobile view.
  const frame = '[data-slot="session-chat-panel"] > .bg-v2-background-bg-base';
  const targets = [
    `[data-component="new-session"]${flag}`,
    `${frame}:has(${flag})`,
    `html[data-model-girl-current="${family}"] ${frame}:has(> [data-slot="session-location-bar"])`,
  ];
  return `${targets.join(",\n")} { --model-girl-art: url("data:image/webp;base64,${image.toString("base64")}"); }`;
}));
const marker = '"__MODEL_GIRL_CSS__"';
if (source.split(marker).length !== 2) throw new Error("Expected one CSS marker in the GUI source");
const bundle = source.replace(marker, () => JSON.stringify([layout, ...artwork].join("\n")));
await mkdir(new URL("dist/", here), { recursive: true });
await writeFile(new URL("dist/gui-experimental.cjs", here), bundle);
