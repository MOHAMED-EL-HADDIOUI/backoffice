import type { Express } from "express";
import { ENV } from "./env";

// Storage keys are flat paths like `generated/1736780000000.png`. Validate
// the shape before handing the key to forge: no traversal segments, no
// backslashes, no absolute paths, no control characters. This is defense in
// depth — forge still decides whether the object exists.
const SAFE_KEY_SEGMENT = /^[A-Za-z0-9._-]+$/;

function isSafeStorageKey(key: string): boolean {
  if (key.startsWith("/") || key.includes("\\")) return false;
  const segments = key.split("/");
  for (const segment of segments) {
    if (!SAFE_KEY_SEGMENT.test(segment)) return false;
    if (segment === "." || segment === "..") return false;
    if (segment.startsWith("~")) return false;
  }
  return segments.length > 0;
}

export function registerStorageProxy(app: Express) {
  app.get("/manus-storage/{*key}", async (req, res) => {
    const rawKey = (req.params as Record<string, string | string[]>).key;
    const key = Array.isArray(rawKey) ? rawKey.join("/") : rawKey;
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }
    if (!isSafeStorageKey(key)) {
      res.status(400).send("Invalid storage key");
      return;
    }

    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }

    try {
      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/"
      );
      forgeUrl.searchParams.set("path", key);

      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` },
      });

      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(
          `[StorageProxy] forge error: ${forgeResp.status} ${body}`
        );
        res.status(502).send("Storage backend error");
        return;
      }

      const { url } = (await forgeResp.json()) as { url: string };
      if (!url) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  });
}
