import fs from "node:fs";
const base = "https://3000-ilbidp7mica0nzvor05am-cc1614b2.us3.manus.computer";
const routes = ["/", "/clients", "/documents", "/settings"];
const targets = await (await fetch("http://127.0.0.1:9222/json/list")).json();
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
  output.push({ route, before, first, afterSkip, next, forward, backward });
}
fs.writeFileSync(
  "/home/ubuntu/smb-backoffice/docs/a11y-cdp-results.json",
  JSON.stringify(
    { generatedAt: new Date().toISOString(), routes: output },
    null,
    2
  )
);
ws.close();
console.log(JSON.stringify(output, null, 2));
