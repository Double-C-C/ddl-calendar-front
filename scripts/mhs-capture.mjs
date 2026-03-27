import { mkdir, appendFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { chromium } from "playwright";

const TARGET_URL = process.env.TARGET_URL ?? "https://www.mihuashi.com/login";
const API_MATCH = process.env.API_MATCH ?? "mihuashi.com/api";
const OUTPUT_FILE = process.env.OUTPUT_FILE ?? "./tmp/captured-responses.jsonl";
const FRONTEND_FEED_DIR = process.env.FRONTEND_FEED_DIR ?? "./public/capture";
const FRONTEND_FEED_LIMIT = Number(process.env.FRONTEND_FEED_LIMIT ?? "50");
const USER_DATA_DIR = process.env.USER_DATA_DIR ?? "./tmp/playwright-profile";
const HEADLESS = process.env.HEADLESS === "1";
const FORWARD_URL = process.env.FORWARD_URL ?? "";

// 每个接口的最近记录缓存，key 为文件路径
const perEndpointRecords = new Map();

function urlToFileName(url) {
  try {
    const { pathname } = new URL(url);
    // 将路径中的 / 替换为 _，去掉首尾下划线，保留字母数字和连字符
    const slug = pathname
      .replace(/\/+/g, "_")
      .replace(/^_|_$/g, "")
      .replace(/[^a-zA-Z0-9_\-]/g, "-");
    return (slug || "index") + ".json";
  } catch {
    return "unknown.json";
  }
}

function shouldCapture(url) {
  if (!API_MATCH) {
    return true;
  }

  // Support /regex/ style matcher, otherwise use plain substring.
  if (API_MATCH.startsWith("/") && API_MATCH.endsWith("/")) {
    const pattern = API_MATCH.slice(1, -1);
    return new RegExp(pattern).test(url);
  }

  return url.includes(API_MATCH);
}

async function ensureOutputDir(filePath) {
  const absolutePath = path.resolve(filePath);
  const dir = path.dirname(absolutePath);
  await mkdir(dir, { recursive: true });
  return absolutePath;
}

async function run() {
  const outputPath = await ensureOutputDir(OUTPUT_FILE);
  // 确保 feed 目录存在
  await mkdir(path.resolve(FRONTEND_FEED_DIR), { recursive: true });

  const context = await chromium.launchPersistentContext(USER_DATA_DIR, {
    headless: HEADLESS,
    viewport: { width: 1400, height: 900 },
  });

  const page = context.pages()[0] ?? (await context.newPage());

  page.on("response", async (response) => {
    const url = response.url();
    if (!shouldCapture(url)) {
      return;
    }

    const headers = response.headers();
    const contentType = headers["content-type"] ?? "";
    if (!contentType.includes("application/json")) {
      return;
    }

    try {
      const body = await response.json();
      const record = {
        at: new Date().toISOString(),
        url,
        status: response.status(),
        method: response.request().method(),
        body,
      };

      await appendFile(outputPath, `${JSON.stringify(record)}\n`, "utf8");

      // 按接口 URL 分文件写入
      const fileName = urlToFileName(url);
      const feedFilePath = path.join(path.resolve(FRONTEND_FEED_DIR), fileName);
      if (!perEndpointRecords.has(feedFilePath)) {
        perEndpointRecords.set(feedFilePath, []);
      }
      const records = perEndpointRecords.get(feedFilePath);
      records.unshift(record);
      if (records.length > FRONTEND_FEED_LIMIT) {
        records.length = FRONTEND_FEED_LIMIT;
      }
      await writeFile(feedFilePath, `${JSON.stringify(records, null, 2)}\n`, "utf8");

      if (FORWARD_URL) {
        try {
          await fetch(FORWARD_URL, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(record),
          });
        } catch (error) {
          console.warn(
            `[forward-fail] ${FORWARD_URL} -> ${(error && error.message) || String(error)}`
          );
        }
      }

      console.log(`[captured] ${record.method} ${record.status} ${record.url}`);
    } catch (error) {
      console.warn(`[skip] ${url} -> ${(error && error.message) || String(error)}`);
    }
  });

  await page.goto(TARGET_URL, { waitUntil: "domcontentloaded" });

  console.log("\n=== Capture is running ===");
  console.log(`Target URL : ${TARGET_URL}`);
  console.log(`Match rule : ${API_MATCH}`);
  console.log(`Output file: ${outputPath}`);
  console.log(`Feed dir   : ${path.resolve(FRONTEND_FEED_DIR)}`);
  if (FORWARD_URL) {
    console.log(`Forward to : ${FORWARD_URL}`);
  }
  console.log("Please log in and perform actions in this browser window.");
  console.log("Press Ctrl+C in terminal when done.\n");

  process.on("SIGINT", async () => {
    console.log("\nStopping capture...");
    await context.close();
    process.exit(0);
  });
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
