#!/usr/bin/env tsx

import { readdir } from "fs/promises";
import path from "path";
import { readJsonFile } from "@/lib/utils/file-operations";
import { IconsDataFileSchema, type IconsDataFile } from "@/lib/types/storage";

type UrlCheckResult =
  | { ok: true; url: string; status: number }
  | { ok: false; url: string; status?: number; error?: string; suggestedUrl?: string; note?: string };

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (true) {
      const current = nextIndex;
      nextIndex += 1;
      if (current >= items.length) return;
      results[current] = await fn(items[current]);
    }
  }

  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return results;
}

async function checkUrl(url: string): Promise<UrlCheckResult> {
  try {
    const isStrict = process.env.URL_CHECK_STRICT === "true";
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        accept: "image/svg+xml,image/*,*/*;q=0.8",
      },
    });

    if (res.status === 200) {
      return { ok: true, url, status: res.status };
    }

    if (res.status === 403) {
      const suggestedUrl = getTerrastructEncodedSlashUrl(url);
      if (suggestedUrl && suggestedUrl !== url) {
        const retry = await fetch(suggestedUrl, {
          method: "GET",
          headers: {
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            accept: "image/svg+xml,image/*,*/*;q=0.8",
          },
        });

        if (retry.status === 200) {
          return { ok: true, url: suggestedUrl, status: retry.status };
        }

        return { ok: false, url, status: res.status, suggestedUrl };
      }

      // Terrastruct returns 403 for some assets when fetched programmatically.
      // In browsers these typically load fine, so treat as a warning by default.
      try {
        const host = new URL(url).hostname;
        if (!isStrict && host === "icons.terrastruct.com") {
          return {
            ok: true,
            url,
            status: res.status,
          };
        }
      } catch {
        // ignore
      }
    }

    return { ok: false, url, status: res.status };
  } catch (error) {
    return {
      ok: false,
      url,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function getTerrastructEncodedSlashUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "icons.terrastruct.com") return null;

    const pathname = parsed.pathname;
    const match = pathname.match(/^\/(icons|images)\/([^/]+)$/);
    if (!match) return null;

    const category = match[1];
    const file = match[2];
    parsed.pathname = `/${category}%2F${file}`;
    return parsed.toString();
  } catch {
    return null;
  }
}

async function loadIconDataFiles(): Promise<Array<{ filePath: string; data: IconsDataFile }>> {
  const dataDir = path.join(process.cwd(), "data");
  const entries = await readdir(dataDir, { withFileTypes: true });

  const iconFiles = entries
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((name) => name.startsWith("icons-") && name.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  const loaded: Array<{ filePath: string; data: IconsDataFile }> = [];

  for (const fileName of iconFiles) {
    const filePath = path.join(dataDir, fileName);
    const raw = await readJsonFile<IconsDataFile>(filePath);
    const data = IconsDataFileSchema.parse(raw);
    loaded.push({ filePath, data });
  }

  return loaded;
}

async function main() {
  const concurrency = Number(process.env.URL_CHECK_CONCURRENCY || "20");
  const isStrict = process.env.URL_CHECK_STRICT === "true";

  const files = await loadIconDataFiles();

  const urls: string[] = [];

  for (const { data } of files) {
    for (const icon of data.icons) {
      if (typeof icon.url === "string" && (icon.url.startsWith("http://") || icon.url.startsWith("https://"))) {
        urls.push(icon.url);
      }
    }
  }

  const uniqueUrls = Array.from(new Set(urls));

  if (uniqueUrls.length === 0) {
    console.log("No HTTP(S) icon URLs found to validate.");
    return;
  }

  console.log(`Validating ${uniqueUrls.length} unique HTTP(S) icon URLs...`);

  const results = await mapLimit(uniqueUrls, concurrency, checkUrl);

  const failed = results.filter((r) => !r.ok);
  const ok403Terrastruct = results.filter((r) => r.ok && r.status === 403);

  if (failed.length > 0) {
    console.error(`\nFAILED: ${failed.length} URL(s) did not return 200\n`);

    for (const r of failed) {
      const details = r.error ? `error=${r.error}` : `status=${r.status ?? "unknown"}`;
      const suggestion = r.suggestedUrl ? ` suggested=${r.suggestedUrl}` : "";
      console.error(`${r.url} (${details})${suggestion}`);
    }

    process.exit(1);
  }

  if (ok403Terrastruct.length > 0 && !isStrict) {
    console.log(
      `\nWARN: ${ok403Terrastruct.length} URL(s) returned 403 from icons.terrastruct.com and were allowed. ` +
      `To fail on these, run with URL_CHECK_STRICT=true.`
    );
  }

  console.log(`\nOK: URL validation complete for ${uniqueUrls.length} URL(s)`);
}

main().catch((error) => {
  console.error("validate-icon-urls failed:", error);
  process.exit(1);
});
