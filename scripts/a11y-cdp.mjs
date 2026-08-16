import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Revue d'accessibilité automatisée : contrat clavier + scan axe-core.
// Prérequis : un Chromium contrôlable avec --remote-debugging-port=9222,
// une session OAuth valide (les routes rendent l'app authentifiée),
// et les variables ci-dessous adaptées à l'environnement courant.
//
// Variables d'environnement (toutes optionnelles) :
//   A11Y_APP_BASE   — URL de l'application (ex. http://localhost:3000)
//   A11Y_CDP_URL    — endpoint CDP (défaut http://127.0.0.1:9222/json/list)
//   A11Y_AXE_SOURCE — chemin du bundle axe-core (défaut : axe-core local)
//   A11Y_OUT        — chemin du rapport JSON (défaut : docs/a11y-cdp-results.json)
const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const base = process.env.A11Y_APP_BASE || process.env.APP_BASE || "";
const cdpListUrl =
  process.env.A11Y_CDP_URL || "http://127.0.0.1:9222/json/list";
const axeSourcePath =
  process.env.A11Y_AXE_SOURCE ||
  path.join(repoRoot, "node_modules", "axe-core", "axe.min.js");
const outPath = process.env.A11Y_OUT
  ? path.resolve(process.env.A11Y_OUT)
  : path.join(repoRoot, "docs", "a11y-cdp-results.json");
const routes = ["/", "/clients", "/documents", "/settings"];

const targets = await (await fetch(cdpListUrl)).json();
const target = targets.find(
  entry => entry.type === "page" && entry.webSocketDebuggerUrl
);
if (!target) throw new Error("Aucune page Chromium contrôlable trouvée");

const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener("message", event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
});
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve, { once: true });
  ws.addEventListener("error", reject, { once: true });
});
const call = (method, params = {}) =>
  new Promise(resolve => {
    const requestId = ++id;
    pending.set(requestId, resolve);
    ws.send(JSON.stringify({ id: requestId, method, params }));
  });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const evaluate = async expression =>
  (await call("Runtime.evaluate", { expression, returnByValue: true })).result
    ?.result?.value;
const active = async () =>
  evaluate(
    `(() => { const e = document.activeElement; return { tag:e?.tagName, id:e?.id, role:e?.getAttribute('role'), text:(e?.innerText || e?.getAttribute('aria-label') || '').trim().slice(0,80), href:e?.getAttribute('href') }; })()`
  );
const press = async (key, modifiers = 0) => {
  await call("Input.dispatchKeyEvent", {
    type: "keyDown",
    key,
    code: key === "Tab" ? "Tab" : key,
    modifiers,
    windowsVirtualKeyCode: key === "Tab" ? 9 : undefined,
    nativeVirtualKeyCode: key === "Tab" ? 9 : undefined,
  });
  await call("Input.dispatchKeyEvent", {
    type: "keyUp",
    key,
    code: key === "Tab" ? "Tab" : key,
    modifiers,
    windowsVirtualKeyCode: key === "Tab" ? 9 : undefined,
    nativeVirtualKeyCode: key === "Tab" ? 9 : undefined,
  });
  await wait(80);
};

// axe-core : le bundle précompilé expose `axe` sur window, puis on lance le
// scan complet en attendant la promesse. Les violations sont réduites à
// id/impact/nombre de nœuds/cible du premier nœud pour rester actionnables.
let axeSource = null;
try {
  axeSource = fs.readFileSync(axeSourcePath, "utf8");
} catch {
  console.warn(
    `axe-core introuvable en ${axeSourcePath} — le scan de règles sera ignoré.`
  );
}
const runAxe = async () => {
  if (!axeSource) return { skipped: "axe-core non disponible" };
  await call("Runtime.evaluate", {
    expression: axeSource,
    returnByValue: true,
  });
  const result = await call("Runtime.evaluate", {
    expression: `window.axe
      .run(document, { resultTypes: ["violations"] })
      .then(r => r.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
        firstTarget: (v.nodes[0] && v.nodes[0].target[0] || "").toString().slice(0, 120),
      })))`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.result?.exceptionDetails) {
    return { error: result.result.exceptionDetails.text };
  }
  return { violations: result.result?.result?.value ?? [] };
};

const output = [];
for (const route of routes) {
  await call("Page.navigate", { url: `${base}${route}` });
  await wait(700);
  const before = await active();
  await press("Tab");
  const first = await active();
  await press("Enter");
  await wait(120);
  const afterSkip = await active();
  await press("Tab");
  const next = await active();
  await press("Tab", 8);
  const forward = await active();
  await press("Tab", 8);
  const backward = await active();
  const axe = await runAxe();
  output.push({
    route,
    before,
    first,
    afterSkip,
    next,
    forward,
    backward,
    axe,
  });
}
fs.writeFileSync(
  outPath,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      appBase: base,
      axeVersion: axeSource ? "axe-core injecté depuis " + axeSourcePath : null,
      routes: output,
    },
    null,
    2
  )
);
ws.close();
console.log(JSON.stringify(output, null, 2));
