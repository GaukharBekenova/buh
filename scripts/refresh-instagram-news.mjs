#!/usr/bin/env node
/**
 * Refresh the site News section from the official Instagram Graph API.
 * Reads INSTAGRAM_ACCESS_TOKEN (and optional INSTAGRAM_USER_ID) from the environment.
 * Never prints the token. Does not scrape Instagram or use unofficial mirrors.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = path.join(ROOT, "js", "config.js");
const I18N_PATH = path.join(ROOT, "js", "i18n.js");
const NEWS_DIR = path.join(ROOT, "assets", "images", "news");
const GRAPH_VERSION = process.env.INSTAGRAM_GRAPH_VERSION || "v21.0";
const MEDIA_FIELDS =
  "id,caption,media_type,media_url,permalink,shortcode,thumbnail_url,timestamp,username,children{media_type,media_url,thumbnail_url}";
const EXPECTED_USERNAME_FALLBACK = "gaukharzabkenkyzy";

export function redact(text, token) {
  let out = String(text ?? "");
  if (token) out = out.split(token).join("[redacted]");
  out = out.replace(/access_token=[^&\s"']+/gi, "access_token=[redacted]");
  out = out.replace(/Bearer\s+[A-Za-z0-9._-]+/g, "Bearer [redacted]");
  return out;
}

export function summarizeCaption(raw) {
  let text = String(raw || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/(^|\s)#[^\s#]+/g, " ").trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];
  let excerpt = sentences
    .slice(0, 2)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
  if (excerpt.length > 220) {
    excerpt = excerpt.slice(0, 220).replace(/\s+\S*$/, "").trim();
  }
  return excerpt;
}

export function shortcodeFromMedia(media) {
  if (media && media.shortcode) return String(media.shortcode);
  const permalink = String((media && media.permalink) || "");
  const match = permalink.match(/instagram\.com\/(?:p|reel|tv)\/([^/?#]+)/i);
  return match ? match[1] : "";
}

export function dateInAlmaty(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Almaty",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function imageUrlForMedia(media) {
  if (!media) return "";
  if (media.media_type === "VIDEO") {
    return media.thumbnail_url || media.media_url || "";
  }
  if (media.media_url) return media.media_url;
  if (media.thumbnail_url) return media.thumbnail_url;
  const children = media.children && Array.isArray(media.children.data) ? media.children.data : [];
  for (const child of children) {
    const url = imageUrlForMedia(child);
    if (url) return url;
  }
  return "";
}

export function jsString(value) {
  return JSON.stringify(String(value ?? ""));
}

export function readSiteConfig(configSource) {
  const sandbox = { window: {} };
  vm.runInNewContext(configSource, sandbox, { timeout: 1000 });
  return sandbox.window.SITE_CONFIG || {};
}

export function extractI18nNews(i18nSource) {
  const found = { ru: ["", "", ""], en: ["", "", ""], kk: ["", "", ""] };
  const langs = ["ru", "en", "kk"];
  let langIndex = 0;
  const re = /"news\.([012])":\s*\n?\s*("(?:\\.|[^"\\])*")/g;
  let match;
  const hits = [];
  while ((match = re.exec(i18nSource))) {
    hits.push({ index: Number(match[1]), value: JSON.parse(match[2]) });
  }
  if (hits.length < 9) {
    throw new Error("Could not read news.0–news.2 for RU/EN/KK in js/i18n.js");
  }
  for (let i = 0; i < 9; i++) {
    const lang = langs[Math.floor(i / 3)];
    found[lang][hits[i].index] = hits[i].value;
  }
  return found;
}

export function replaceConfigNews(configSource, posts) {
  const block = formatNewsBlock(posts);
  const next = configSource.replace(
    /  \/\/ ——— Новости[\s\S]*?  news: \[[\s\S]*?\n  \],/,
    `  // ——— Новости (последние посты Instagram; обновляет GitHub Actions) ———\n  news: [\n${block}\n  ],`
  );
  if (next === configSource && !configSource.includes(block)) {
    throw new Error("Could not replace the news array in js/config.js");
  }
  return next;
}

export function replaceI18nNews(i18nSource, captionsByLang) {
  const langs = ["ru", "en", "kk"];
  let langIndex = 0;
  let seen = 0;
  const next = i18nSource.replace(
    /"news\.([012])":\s*\n?\s*"(?:\\.|[^"\\])*"/g,
    (full, index) => {
      const lang = langs[langIndex];
      const value = captionsByLang[lang][Number(index)] || "";
      seen += 1;
      if (Number(index) === 2) langIndex += 1;
      return `"news.${index}":\n        ${jsString(value)}`;
    }
  );
  if (seen !== 9) {
    throw new Error("Could not update news.0–news.2 for RU/EN/KK in js/i18n.js");
  }
  return next;
}

export function formatNewsBlock(posts) {
  return posts
    .map((post, idx) => {
      const comma = idx === posts.length - 1 ? "" : ",";
      return [
        "    {",
        `      id: ${jsString(post.id)},`,
        `      url: ${jsString(post.url)},`,
        `      date: ${jsString(post.date)},`,
        `      image: ${jsString(post.image)},`,
        `      caption: ${jsString(post.caption)},`,
        `      captionEn: ${jsString(post.captionEn)},`,
        `      captionKk: ${jsString(post.captionKk)}`,
        `    }${comma}`
      ].join("\n");
    })
    .join("\n");
}

export function currentNewsState(config, i18nNews) {
  const posts = Array.isArray(config.news) ? config.news.filter(Boolean).slice(0, 3) : [];
  return posts.map((post, index) => ({
    id: String(post.id || ""),
    url: String(post.url || ""),
    date: String(post.date || ""),
    image: String(post.image || ""),
    caption: String(post.caption || i18nNews.ru[index] || ""),
    captionEn: String(post.captionEn || i18nNews.en[index] || post.caption || ""),
    captionKk: String(post.captionKk || i18nNews.kk[index] || post.caption || "")
  }));
}

export function buildUpdatedPosts(mediaItems, previousPosts) {
  const previousById = new Map(previousPosts.map((post) => [post.id, post]));
  return mediaItems.map((media) => {
    const id = shortcodeFromMedia(media);
    if (!id) {
      throw new Error("Instagram Graph API media is missing a shortcode/permalink");
    }
    const previous = previousById.get(id);
    const excerpt = summarizeCaption(media.caption);
    const permalink =
      media.permalink ||
      (media.media_type === "VIDEO"
        ? `https://www.instagram.com/reel/${id}/`
        : `https://www.instagram.com/p/${id}/`);
    return {
      id,
      url: permalink.split("?")[0],
      date: dateInAlmaty(media.timestamp) || (previous && previous.date) || "",
      image: `assets/images/news/${id}`,
      caption: previous ? previous.caption : excerpt,
      captionEn: previous ? previous.captionEn : excerpt,
      captionKk: previous ? previous.captionKk : excerpt,
      graphId: media.id,
      imageUrl: imageUrlForMedia(media)
    };
  });
}

export function newsIdsChanged(previousPosts, nextPosts) {
  const prev = previousPosts.map((post) => post.id).join(",");
  const next = nextPosts.map((post) => post.id).join(",");
  return prev !== next;
}

export function missingNewsImages(posts) {
  return posts.some((post) => {
    const base = path.join(ROOT, post.image);
    return !fs.existsSync(base + ".jpg") || !fs.existsSync(base + ".webp");
  });
}

function log(message) {
  process.stdout.write(redact(message, process.env.INSTAGRAM_ACCESS_TOKEN) + "\n");
}

async function graphGet(host, pathname, token, searchParams) {
  const url = new URL(`https://${host}/${GRAPH_VERSION}${pathname}`);
  Object.entries(searchParams || {}).forEach(([key, value]) => {
    if (value != null && value !== "") url.searchParams.set(key, String(value));
  });
  const headers = { Authorization: `Bearer ${token}` };
  let response = await fetch(url, { headers });
  let body = await response.json().catch(() => ({}));
  if (!response.ok && token) {
    url.searchParams.set("access_token", token);
    response = await fetch(url);
    body = await response.json().catch(() => ({}));
  }
  if (!response.ok) {
    const err = body && body.error ? body.error : {};
    const detail = redact(
      `${host}${pathname} failed (${response.status}): ${err.message || response.statusText}`,
      token
    );
    const error = new Error(detail);
    error.status = response.status;
    error.payload = err;
    throw error;
  }
  return body;
}

function unwrapMe(payload) {
  if (!payload) return {};
  if (Array.isArray(payload.data) && payload.data[0]) return payload.data[0];
  return payload;
}

async function resolveInstagramLoginUser(token) {
  const me = unwrapMe(
    await graphGet("graph.instagram.com", "/me", token, {
      fields: "id,user_id,username"
    })
  );
  const userId = me.user_id || me.id;
  if (!userId) throw new Error("Instagram Login /me did not return a user id");
  return { host: "graph.instagram.com", userId: String(userId), username: me.username || "" };
}

async function resolveFacebookLoginUser(token, expectedUsername) {
  const accounts = await graphGet("graph.facebook.com", "/me/accounts", token, {
    fields: "id,name,instagram_business_account{id,username}"
  });
  const pages = Array.isArray(accounts.data) ? accounts.data : [];
  const matched = pages
    .map((page) => page.instagram_business_account)
    .filter(Boolean)
    .find((ig) => !expectedUsername || String(ig.username || "").toLowerCase() === expectedUsername);
  const fallback = pages.map((page) => page.instagram_business_account).filter(Boolean)[0];
  const ig = matched || fallback;
  if (!ig || !ig.id) {
    throw new Error("Facebook Login token did not return a linked Instagram professional account");
  }
  return {
    host: "graph.facebook.com",
    userId: String(ig.id),
    username: ig.username || ""
  };
}

async function resolveAccount(token, configuredUserId, expectedUsername) {
  const errors = [];
  if (configuredUserId) {
    for (const host of ["graph.instagram.com", "graph.facebook.com"]) {
      try {
        const profile = await graphGet(host, `/${configuredUserId}`, token, {
          fields: "id,username"
        });
        return {
          host,
          userId: String(profile.id || configuredUserId),
          username: profile.username || ""
        };
      } catch (error) {
        errors.push(error.message);
      }
    }
  }
  try {
    return await resolveInstagramLoginUser(token);
  } catch (error) {
    errors.push(error.message);
  }
  try {
    return await resolveFacebookLoginUser(token, expectedUsername);
  } catch (error) {
    errors.push(error.message);
  }
  throw new Error("Could not resolve the Instagram professional account. " + errors.join(" | "));
}

async function fetchLatestMedia(account, token) {
  const payload = await graphGet(account.host, `/${account.userId}/media`, token, {
    fields: MEDIA_FIELDS,
    limit: "3"
  });
  const items = Array.isArray(payload.data) ? payload.data.slice() : [];
  items.sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")));
  return items.slice(0, 3);
}

async function downloadBinary(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Image download failed (${response.status})`);
  }
  return Buffer.from(await response.arrayBuffer());
}

function runTool(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${command} failed: ${(result.stderr || result.stdout || "").trim()}`);
  }
}

function convertToJpegAndWebp(inputPath, jpgPath, webpPath) {
  runTool("convert", [inputPath, "-auto-orient", "-strip", jpgPath]);
  runTool("cwebp", ["-quiet", "-q", "80", jpgPath, "-o", webpPath]);
}

async function writeImages(posts, tmpDir) {
  fs.mkdirSync(tmpDir, { recursive: true });
  for (const post of posts) {
    if (!post.imageUrl) {
      throw new Error(`No image URL returned for post ${post.id}`);
    }
    const rawPath = path.join(tmpDir, `${post.id}.download`);
    const jpgPath = path.join(tmpDir, `${post.id}.jpg`);
    const webpPath = path.join(tmpDir, `${post.id}.webp`);
    fs.writeFileSync(rawPath, await downloadBinary(post.imageUrl));
    convertToJpegAndWebp(rawPath, jpgPath, webpPath);
    post._jpgPath = jpgPath;
    post._webpPath = webpPath;
  }
}

function commitNewsFiles(posts, configSource, i18nSource) {
  fs.mkdirSync(NEWS_DIR, { recursive: true });
  const keep = new Set();
  for (const post of posts) {
    const jpgDest = path.join(NEWS_DIR, `${post.id}.jpg`);
    const webpDest = path.join(NEWS_DIR, `${post.id}.webp`);
    fs.copyFileSync(post._jpgPath, jpgDest);
    fs.copyFileSync(post._webpPath, webpDest);
    keep.add(`${post.id}.jpg`);
    keep.add(`${post.id}.webp`);
  }
  for (const name of fs.readdirSync(NEWS_DIR)) {
    if (!keep.has(name)) fs.unlinkSync(path.join(NEWS_DIR, name));
  }
  const publicPosts = posts.map(({ id, url, date, image, caption, captionEn, captionKk }) => ({
    id,
    url,
    date,
    image,
    caption,
    captionEn,
    captionKk
  }));
  fs.writeFileSync(CONFIG_PATH, replaceConfigNews(configSource, publicPosts));
  fs.writeFileSync(
    I18N_PATH,
    replaceI18nNews(i18nSource, {
      ru: publicPosts.map((post) => post.caption),
      en: publicPosts.map((post) => post.captionEn),
      kk: publicPosts.map((post) => post.captionKk)
    })
  );
}

export async function refreshNews(options = {}) {
  const token = String(options.token ?? process.env.INSTAGRAM_ACCESS_TOKEN ?? "").trim();
  const configuredUserId = String(
    options.userId ?? process.env.INSTAGRAM_USER_ID ?? ""
  ).trim();
  if (!token) {
    log("INSTAGRAM_ACCESS_TOKEN is not set; leaving current news unchanged.");
    return { skipped: true, changed: false };
  }

  const configSource = fs.readFileSync(CONFIG_PATH, "utf8");
  const i18nSource = fs.readFileSync(I18N_PATH, "utf8");
  const config = readSiteConfig(configSource);
  const i18nNews = extractI18nNews(i18nSource);
  const previousPosts = currentNewsState(config, i18nNews);
  const expectedUsername = String(config.instagram || EXPECTED_USERNAME_FALLBACK)
    .replace(/^@/, "")
    .trim()
    .toLowerCase();

  const account = await resolveAccount(token, configuredUserId, expectedUsername);
  if (account.username && account.username.toLowerCase() !== expectedUsername) {
    throw new Error(
      `Token belongs to @${account.username}, expected @${expectedUsername}; leaving news unchanged.`
    );
  }

  const mediaItems = await fetchLatestMedia(account, token);
  if (!mediaItems.length) {
    throw new Error("Instagram Graph API returned no media; leaving news unchanged.");
  }

  const nextPosts = buildUpdatedPosts(mediaItems, previousPosts);
  const idsChanged = newsIdsChanged(previousPosts, nextPosts);
  const imagesMissing = missingNewsImages(previousPosts);
  if (!idsChanged && !imagesMissing) {
    log("Latest Instagram posts are unchanged; no commit needed.");
    return { skipped: false, changed: false, posts: nextPosts.map((post) => post.id) };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ig-news-"));
  try {
    if (!idsChanged && imagesMissing) {
      for (const post of nextPosts) {
        const prev = previousPosts.find((item) => item.id === post.id);
        if (prev) {
          post.caption = prev.caption;
          post.captionEn = prev.captionEn;
          post.captionKk = prev.captionKk;
          post.date = prev.date || post.date;
          post.url = prev.url || post.url;
        }
      }
    }
    await writeImages(nextPosts, tmpDir);
    commitNewsFiles(nextPosts, configSource, i18nSource);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  log(
    idsChanged
      ? `Updated news to posts: ${nextPosts.map((post) => post.id).join(", ")}`
      : "Restored missing news images for the current posts."
  );
  return { skipped: false, changed: true, posts: nextPosts.map((post) => post.id) };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  refreshNews().catch((error) => {
    process.stderr.write(redact(error && error.message ? error.message : error, process.env.INSTAGRAM_ACCESS_TOKEN) + "\n");
    process.exit(1);
  });
}
