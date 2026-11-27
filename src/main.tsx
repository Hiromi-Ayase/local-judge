import { createRoot } from "react-dom/client";
import { App } from "./App";
import type { Catalog } from "./judge/types";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import "./style.css";
const root = createRoot(document.getElementById("root")!);
async function boot() {
  try {
    const response = await fetch(
      `${import.meta.env.BASE_URL}problems/catalog.json`,
    );
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    const catalog = (await response.json()) as Catalog;
    if (!catalog.categories?.some((c) => c.problems.length))
      throw Error("Empty catalog");
    root.render(<App catalog={catalog} />);
  } catch (error) {
    root.render(
      <main role="alert">
        問題セットを読み込めませんでした。 {String(error)}{" "}
        <button onClick={() => void boot()}>再試行</button>
      </main>,
    );
  }
}
void boot();
