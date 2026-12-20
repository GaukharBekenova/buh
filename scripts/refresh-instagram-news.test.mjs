import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildUpdatedPosts,
  extractI18nNews,
  newsIdsChanged,
  readSiteConfig,
  redact,
  replaceConfigNews,
  replaceI18nNews,
  shortcodeFromMedia,
  summarizeCaption
} from "./refresh-instagram-news.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("missing token exits successfully and leaves news files unchanged", () => {
  const beforeConfig = fs.readFileSync(path.join(ROOT, "js", "config.js"), "utf8");
  const beforeI18n = fs.readFileSync(path.join(ROOT, "js", "i18n.js"), "utf8");
  const result = spawnSync(process.execPath, ["scripts/refresh-instagram-news.mjs"], {
    cwd: ROOT,
    env: { ...process.env, INSTAGRAM_ACCESS_TOKEN: "", INSTAGRAM_USER_ID: "" },
    encoding: "utf8"
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /leaving current news unchanged/);
  assert.equal(fs.readFileSync(path.join(ROOT, "js", "config.js"), "utf8"), beforeConfig);
  assert.equal(fs.readFileSync(path.join(ROOT, "js", "i18n.js"), "utf8"), beforeI18n);
});

test("redact removes tokens from logs", () => {
  const token = "IGQVJsecretTOKEN123";
  const text = `https://graph.instagram.com/me?access_token=${token} Authorization Bearer ${token}`;
  const cleaned = redact(text, token);
  assert.equal(cleaned.includes(token), false);
  assert.match(cleaned, /\[redacted\]/);
});

test("summarizeCaption uses the real caption text without hashtags", () => {
  const excerpt = summarizeCaption(
    "Налоговый календарь на декабрь 2026 года. Сохраните сроки.\n\n#Налоги #Бухгалтер"
  );
  assert.equal(excerpt, "Налоговый календарь на декабрь 2026 года. Сохраните сроки.");
});

test("shortcode comes from Graph API shortcode or permalink", () => {
  assert.equal(shortcodeFromMedia({ shortcode: "AbC_12" }), "AbC_12");
  assert.equal(
    shortcodeFromMedia({ permalink: "https://www.instagram.com/reel/AbC_12/" }),
    "AbC_12"
  );
});

test("unchanged post ids keep curated RU/EN/KK captions", () => {
  const previous = [
    {
      id: "KeepMe",
      caption: "RU curated",
      captionEn: "EN curated",
      captionKk: "KK curated"
    }
  ];
  const next = buildUpdatedPosts(
    [
      {
        id: "1",
        shortcode: "KeepMe",
        permalink: "https://www.instagram.com/p/KeepMe/",
        timestamp: "2026-12-07T10:00:00+0000",
        caption: "Новый сырой текст из API",
        media_type: "IMAGE",
        media_url: "https://example.invalid/image.jpg"
      }
    ],
    previous
  );
  assert.equal(next[0].caption, "RU curated");
  assert.equal(next[0].captionEn, "EN curated");
  assert.equal(next[0].captionKk, "KK curated");
  assert.equal(newsIdsChanged(previous, next), false);
});

test("config and i18n rewrites keep three language captions", () => {
  const configSource = fs.readFileSync(path.join(ROOT, "js", "config.js"), "utf8");
  const i18nSource = fs.readFileSync(path.join(ROOT, "js", "i18n.js"), "utf8");
  const config = readSiteConfig(configSource);
  const current = extractI18nNews(i18nSource);
  assert.equal(config.news.length, 3);
  assert.equal(current.ru.length, 3);
  assert.equal(current.en[0].includes("annual paid leave"), true);
  assert.equal(current.kk[0].includes("демалыс"), true);

  const rewrittenConfig = replaceConfigNews(configSource, config.news.map((post, index) => ({
    id: post.id,
    url: post.url,
    date: post.date,
    image: post.image,
    caption: post.caption,
    captionEn: current.en[index],
    captionKk: current.kk[index]
  })));
  const rewrittenI18n = replaceI18nNews(i18nSource, current);
  const nextConfig = readSiteConfig(rewrittenConfig);
  const nextI18n = extractI18nNews(rewrittenI18n);
  assert.deepEqual(
    Array.from(nextConfig.news.map((post) => post.id)),
    Array.from(config.news.map((post) => post.id))
  );
  assert.deepEqual(nextI18n, current);
});

test("client scripts do not contain an Instagram access token", () => {
  for (const rel of ["js/config.js", "js/i18n.js", "js/main.js", "index.html"]) {
    const source = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.equal(/INSTAGRAM_ACCESS_TOKEN|graph\.instagram\.com|graph\.facebook\.com/.test(source), false);
  }
});

test("temp conversion tools exist for workflow images", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ig-news-test-"));
  const sample = path.join(ROOT, "assets", "images", "news", "DhIA-Jdo9xq.jpg");
  const webp = path.join(tmp, "sample.webp");
  const converted = spawnSync("cwebp", ["-quiet", "-q", "80", sample, "-o", webp], {
    encoding: "utf8"
  });
  assert.equal(converted.status, 0);
  assert.equal(fs.existsSync(webp), true);
  fs.rmSync(tmp, { recursive: true, force: true });
});
