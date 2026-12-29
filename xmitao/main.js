"use strict";
// 预编译常用正则（放顶层避免 TDZ 报错）
const RE_HOST = /^https?:\/\/([^\/:?#]+)/i;
const RE_ABS_HTTP = /^https?:\/\//i;
const RE_ORIGIN = /^https?:\/\/[^/]+/i;
const RE_BAD_MEDIA = /vod\.jpg|preview|trailer|poster|thumb|\.(?:jpg|jpeg|png|gif|webp|css|js|svg|ico)(?:\?|$)/i;
const RE_DIRECT_MEDIA = /\.(?:m3u8|mp4|flv|webm)(?:\?|$)/i;
const RE_M3U8_URL = /\.m3u8(?:\?|$)/i;
const RE_PROXY_PLAYLIST = /source-playlist\.m3u8/i;
const RE_SIGNED_TOKEN = /^eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{8,}$/;
const RE_H1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i;
const RE_TITLE_TAG = /<title>([^<]+)<\/title>/i;
const RE_OG_IMG = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i;
const RE_OG_IMG_ALT = /content=["']([^"']+)["'][^>]+property=["']og:image["']/i;
const RE_SKIP_JSON_KEYS = /^(?:related|related_videos|recommends?|similar|guess|hot|ranking|banners?|ads?|comments?|tags?|actors?|categories)$/i;

const sourceName = "蜜桃";
const BASES = ["https://www.xmitao.cc"];
const API_BASE = "https://api.xmitao.cc";
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

const CATEGORIES = [
  { id: "c0", name: "热门推荐", path: "/picks", pagePath: "/picks?page={page}" },
  { id: "c1", name: "国产自拍", path: "/cn-av", pagePath: "/cn-av?page={page}" },
  { id: "c2", name: "日韩AV", path: "/jp-av", pagePath: "/jp-av?page={page}" },
  { id: "c3", name: "成人短剧", path: "/ai-duanju", pagePath: "/ai-duanju?page={page}" },
  { id: "c4", name: "蓝光超清", path: "/hd-av", pagePath: "/hd-av?page={page}" },
  { id: "c5", name: "欧美精品", path: "/oumei-av", pagePath: "/oumei-av?page={page}" },
  { id: "c6", name: "异族风情", path: "/yzfq", pagePath: "/yzfq?page={page}" },
  { id: "c7", name: "成人动漫", path: "/adult-anime", pagePath: "/adult-anime?page={page}" },
  { id: "s0", name: "推荐", path: "/short-video", pagePath: "/short-video?page={page}" },
  { id: "s1", name: "欧美网红", path: "/short-video/category/oumeiwh", pagePath: "/short-video/category/oumeiwh?page={page}" },
  { id: "s2", name: "丝袜制服", path: "/short-video/category/swzf", pagePath: "/short-video/category/swzf?page={page}" },
  { id: "s3", name: "SM调教", path: "/short-video/category/sm-bdsm", pagePath: "/short-video/category/sm-bdsm?page={page}" },
  { id: "s4", name: "学生校园", path: "/short-video/category/xsxy", pagePath: "/short-video/category/xsxy?page={page}" },
  { id: "s5", name: "吃瓜黑料", path: "/short-video/category/chigua", pagePath: "/short-video/category/chigua?page={page}" },
  { id: "s6", name: "口交自慰", path: "/short-video/category/kjzw", pagePath: "/short-video/category/kjzw?page={page}" }
];

const PAGE_CACHE = {};
const PAGE_CACHE_KEYS = [];
const SHORT_ROW_CACHE = {};
const SHORT_ROW_KEYS = [];
const LINE_SPEED_CACHE = {};

function cacheGet(key, ttlMs) {
  const entry = PAGE_CACHE[key];
  if (!entry) return null;
  if (Date.now() - entry.ts > ttlMs) {
    delete PAGE_CACHE[key];
    return null;
  }
  return entry.val;
}

function cacheSet(key, val) {
  if (!Object.prototype.hasOwnProperty.call(PAGE_CACHE, key)) {
    PAGE_CACHE_KEYS.push(key);
    while (PAGE_CACHE_KEYS.length > 48) {
      delete PAGE_CACHE[PAGE_CACHE_KEYS.shift()];
    }
  }
  PAGE_CACHE[key] = { val, ts: Date.now() };
}

function cacheShortRow(sid, row) {
  if (!sid || !row || typeof row !== "object") return;
  if (!Object.prototype.hasOwnProperty.call(SHORT_ROW_CACHE, sid)) {
    SHORT_ROW_KEYS.push(sid);
    while (SHORT_ROW_KEYS.length > 200) {
      delete SHORT_ROW_CACHE[SHORT_ROW_KEYS.shift()];
    }
  }
  SHORT_ROW_CACHE[sid] = { row, ts: Date.now() };
}

function getCachedShortRow(sid) {
  const entry = SHORT_ROW_CACHE[sid];
  if (!entry) return null;
  if (Date.now() - entry.ts > 900000) {
    delete SHORT_ROW_CACHE[sid];
    return null;
  }
  return entry.row;
}

function hostnameOf(url) {
  const m = RE_HOST.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}

function originOf(url) {
  const m = RE_ORIGIN.exec(url || "");
  return m ? m[0] : BASE;
}

function registerHost(url) {
  const h = hostnameOf(url);
  if (!h || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    const next = cur.filter((item) => item !== h).concat([h]).slice(-16);
    host.setDynamicHosts(next);
  } catch (e) { /* ignore */ }
}

function fetchHtmlDetail(path, timeoutMs) {
  let lastError = null;
  const ordered = [BASE].concat(BASES.filter((b) => b !== BASE));
  for (let i = 0; i < ordered.length; i++) {
    const base = ordered[i];
    try {
      const reqUrl = RE_ABS_HTTP.test(path) ? path : (base + path);
      registerHost(reqUrl);
      const response = host.fetchText({
        url: reqUrl,
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "zh-CN,zh;q=0.9",
          Referer: base + "/",
        },
        timeoutMs: timeoutMs || 15000,
        followRedirects: true,
      });
      BASE = base;
      if (typeof response === "string") {
        return { body: response, finalUrl: reqUrl };
      }
      const finalUrl = (response && (response.finalUrl || response.url)) || reqUrl;
      registerHost(finalUrl);
      return { body: (response && response.body) || "", finalUrl };
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error(sourceName + "请求失败");
}

function fetchApi(url, referer, timeoutMs, opts) {
  registerHost(url);
  const ref = referer || (BASE + "/");
  const headers = {
    "User-Agent": UA,
    Accept: "application/json, text/plain, */*",
    "Accept-Language": "zh-CN,zh;q=0.9",
    Origin: originOf(ref),
    Referer: ref,
  };
  if (opts && opts.token) {
    headers.Authorization = "Bearer " + opts.token;
  }
  const req = {
    url: url,
    method: (opts && opts.method) || "GET",
    headers: headers,
    timeoutMs: timeoutMs || 12000,
    followRedirects: true,
  };
  if (opts && opts.body !== undefined) {
    req.body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
    req.headers["Content-Type"] = "application/json";
  }
  const response = host.fetchText(req);
  if (typeof response === "string") return { body: response, finalUrl: url, status: 200 };
  const finalUrl = (response && (response.finalUrl || response.url)) || url;
  registerHost(finalUrl);
  return {
    body: (response && response.body) || "",
    finalUrl,
    status: (response && (response.status || response.statusCode)) || 0,
  };
}

function decode(text) {
  if (!text || text.indexOf("&") < 0) return String(text || "");
  return String(text)
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}

function base64DecodeUtf8(str) {
  const s = String(str || "").replace(/\s+/g, "");
  if (!s) return "";
  const norm = s.replace(/-/g, "+").replace(/_/g, "/");
  const pad = norm.length % 4 ? norm + "====".slice(norm.length % 4) : norm;
  if (typeof host.base64Decode === "function" && typeof host.utf8Decode === "function") {
    try {
      return host.utf8Decode(host.base64Decode(pad));
    } catch (e) { /* 回退纯 JS */ }
  }
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let i = 0; i < pad.length; i += 4) {
    const c1 = chars.indexOf(pad[i]);
    const c2 = chars.indexOf(pad[i + 1]);
    const c3 = pad[i + 2] && pad[i + 2] !== "=" ? chars.indexOf(pad[i + 2]) : -1;
    const c4 = pad[i + 3] && pad[i + 3] !== "=" ? chars.indexOf(pad[i + 3]) : -1;
    if (c1 < 0 || c2 < 0) break;
    bytes.push((c1 << 2) | (c2 >> 4));
    if (c3 >= 0) bytes.push(((c2 & 15) << 4) | (c3 >> 2));
    if (c4 >= 0) bytes.push(((c3 & 3) << 6) | c4);
  }
  let pct = "";
  for (let i = 0; i < bytes.length; i++) {
    pct += "%" + ("0" + bytes[i].toString(16)).slice(-2);
  }
  try {
    return decodeURIComponent(pct);
  } catch (e) {
    let raw = "";
    for (let i = 0; i < bytes.length; i++) raw += String.fromCharCode(bytes[i]);
    return raw;
  }
}

function stripTags(html) {
  return decode(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function absolute(ref, baseUrl) {
  if (!ref) return "";
  ref = decode(ref).trim();
  if (RE_ABS_HTTP.test(ref)) return ref;
  if (ref.indexOf("//") === 0) return "https:" + ref;
  const originBase = baseUrl || (BASE + "/");
  if (ref.indexOf("/") === 0) {
    return originOf(originBase) + ref;
  }
  try {
    return host.resolveUrl(originBase, ref);
  } catch (e) {
    return originBase.replace(/\/[^/]*$/, "/") + ref;
  }
}

// 统一补全封面地址：/uploads/... 与 /api/... 必须拼接 API_BASE
function normalizeCoverUrl(raw, fallbackBase) {
  if (!raw) return "";
  const s = decode(String(raw)).replace(/\\\//g, "/").trim();
  if (!s || s.indexOf("data:") === 0) return "";
  if (RE_ABS_HTTP.test(s)) {
    registerHost(s);
    return s;
  }
  if (s.indexOf("//") === 0) {
    const u = "https:" + s;
    registerHost(u);
    return u;
  }
  if (/^\/(?:uploads|storage|api|media|static\/uploads)\//i.test(s)) {
    const u = API_BASE + s;
    registerHost(u);
    return u;
  }
  const u = absolute(s, fallbackBase || (API_BASE + "/"));
  if (u) registerHost(u);
  return u;
}

function isShortVideoId(id) {
  return String(id || "").indexOf("short-video/") === 0;
}

function unwrapShortRow(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.video && typeof raw.video === "object") {
    return Object.assign({}, raw, raw.video);
  }
  if (raw.short_video && typeof raw.short_video === "object") {
    return Object.assign({}, raw, raw.short_video);
  }
  return raw;
}

function extractShortCover(row) {
  if (!row || typeof row !== "object") return "";
  const keys = [
    "cover", "cover_url", "coverUrl", "cover_image", "coverImage",
    "poster", "poster_url", "posterUrl", "thumbnail", "thumbnail_url",
    "thumb", "thumb_url", "pic", "pic_url", "image", "image_url",
    "snapshot", "first_frame", "preview_image"
  ];
  for (let i = 0; i < keys.length; i++) {
    const v = row[keys[i]];
    if (typeof v === "string" && v.trim()) {
      return normalizeCoverUrl(v, API_BASE + "/");
    }
  }
  return "";
}

function parseCards(html, categoryName, baseUrl) {
  const items = [], seen = {};
  const re = /href=["']\/(cn-av|jp-av|ai-duanju|hd-av|oumei-av|yzfq|adult-anime|picks|short-video)\/([a-zA-Z0-9][a-zA-Z0-9_-]*)["']/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[2] === "category") continue;
    const id = m[1] + "/" + m[2];
    if (seen[id]) continue;
    const windowHtml = html.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const src = /(?:data-src|data-original|src)=["']([^"']+)["']/i.exec(img[0]);
      if (src && src[1].indexOf("data:") !== 0) cover = normalizeCoverUrl(src[1], baseUrl);
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? decode(a[1]).trim() : "";
    }
    if (!title) continue;
    const ep = /(?:更新至|全)(\d+)集/.exec(windowHtml);
    const total = ep ? Number(ep[1]) : 1;
    const drama = {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "", cover, coverUrl: cover,
      remark: ep ? ("更新至" + total + "集") : "",
      totalEpisode: total, episodeCount: total,
    };
    seen[id] = drama;
    items.push(drama);
  }
  return items;
}

function categories() { return CATEGORIES; }

function validCategory(category) {
  if (category === "" || category === null || category === undefined) return true;
  const key = typeof category === "object"
    ? String(category.id || category.name || "").trim()
    : String(category).trim();
  if (!key) return true;
  return CATEGORIES.some((c) => c.id === key || c.name === key);
}

// ---------- 短视频列表拉取与翻页（真实协议：limit=20 + mode/category + cursor + exclude） ----------

function fetchShortVideoCatalog(entry, page) {
  const slug = entry.path.indexOf("/category/") >= 0 ? entry.path.split("/category/")[1] : "";
  const referer = BASE + entry.path;

  const cursorKey = "sv:cursor:" + entry.id + ":" + page;
  const seenListKey = "sv:seenlist:" + entry.id;
  const cursor = page > 1 ? cacheGet(cursorKey, 600000) : "";
  const prevSeenList = page <= 1 ? [] : (cacheGet(seenListKey, 600000) || []);
  const seenMap = {};
  for (let i = 0; i < prevSeenList.length; i++) seenMap[prevSeenList[i]] = true;

  const qs = ["limit=20", "lang=zh-CN"];
  if (slug) {
    qs.push("category=" + encodeURIComponent(slug));
  } else {
    qs.push("mode=recommend");
  }
  if (cursor) {
    qs.push("cursor=" + encodeURIComponent(cursor));
  } else if (page > 1) {
    qs.push("page=" + page);
  }
  if (page > 1 && prevSeenList.length > 0) {
    qs.push("exclude=" + encodeURIComponent(prevSeenList.slice(-80).join(",")));
  }

  const apiUrl = API_BASE + "/api/v1/public/vod/short-videos/feed?" + qs.join("&");
  let rep = null;
  let data = null;
  let rows = [];
  try {
    const r = fetchApi(apiUrl, referer, 12000);
    rep = JSON.parse((r && r.body) || "{}");
    data = (rep && rep.data) || rep;
    rows = (data && (data.items || data.list || data.videos || data.records)) || (Array.isArray(data) ? data : []);
  } catch (e) {
    rows = [];
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    return { items: [], hasMore: false };
  }

  const nextCursor = (data && (data.next_cursor || data.nextCursor || data.cursor))
    || (rep && (rep.next_cursor || rep.nextCursor))
    || "";
  if (nextCursor && typeof nextCursor === "string") {
    cacheSet("sv:cursor:" + entry.id + ":" + (page + 1), nextCursor);
  }

  const nextSeenList = prevSeenList.slice();
  const items = [];
  let newCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = unwrapShortRow(rows[i]);
    if (!row) continue;
    const sid = String(row.id || row.video_id || row.slug || "").trim();
    if (!sid) continue;
    cacheShortRow(sid, row);
    if (row.slug && String(row.slug) !== sid) cacheShortRow(String(row.slug), row);

    if (seenMap[sid]) {
      if (page > 1) continue;
    } else {
      seenMap[sid] = true;
      nextSeenList.push(sid);
      newCount++;
    }

    const sourceId = "short-video/" + sid;
    const title = String(row.title || row.name || row.desc || row.description || ("短视频 " + sid)).trim();
    const cover = extractShortCover(row);
    const dur = row.duration_text || row.duration || "";
    items.push({
      id: host.dramaId(sourceId),
      source: host.source,
      sourceId,
      title,
      name: title,
      channelName: sourceName,
      categoryName: entry.name,
      cover,
      coverUrl: cover,
      remark: dur ? String(dur) : "",
      totalEpisode: 1,
      episodeCount: 1,
    });
  }
  cacheSet(seenListKey, nextSeenList.slice(-200));

  let hasMore = false;
  if (data && typeof data.has_more === "boolean") {
    hasMore = data.has_more;
  } else if (data && typeof data.hasMore === "boolean") {
    hasMore = data.hasMore;
  } else if (nextCursor) {
    hasMore = true;
  } else {
    hasMore = newCount > 0;
  }
  if (page > 1 && newCount === 0) hasMore = false;

  return { items, hasMore };
}

function catalogPage(page, category) {
  const key = typeof category === "object" && category
    ? String(category.id || category.name || "").trim()
    : String(category || "").trim();
  const entry = CATEGORIES.filter((c) => c.id === key || c.name === key)[0] || CATEGORIES[0];
  if (entry.id.indexOf("s") === 0) {
    return fetchShortVideoCatalog(entry, page);
  }
  const path = page > 1 ? entry.pagePath.replace(/\{\{?page\}\}?/g, String(page)) : entry.path;
  const res = fetchHtmlDetail(path);
  const items = parseCards(res.body, entry.name, res.finalUrl);
  return { items, hasMore: items.length >= 24 };
}

function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = page > 1
    ? ("/search?keyword=" + encodeURIComponent(q) + "&page=" + page)
    : ("/search?keyword=" + encodeURIComponent(q));
  const res = fetchHtmlDetail(path);
  const items = parseCards(res.body, "", res.finalUrl);
  return { items, hasMore: items.length >= 24 };
}

// ---------- 访客鉴权（/api/v1/app/auth/guest） ----------

function extractToken(obj) {
  if (!obj || typeof obj !== "object") return "";
  const directKeys = ["access_token", "accessToken", "token", "jwt", "auth_token", "authToken"];
  for (let i = 0; i < directKeys.length; i++) {
    const v = obj[directKeys[i]];
    if (typeof v === "string" && v.length >= 16) return v;
  }
  const nestedKeys = ["data", "result", "auth", "session", "user"];
  for (let i = 0; i < nestedKeys.length; i++) {
    const sub = obj[nestedKeys[i]];
    if (sub && typeof sub === "object") {
      const found = extractToken(sub);
      if (found) return found;
    }
  }
  return "";
}

function getGuestToken(referer, forceFresh) {
  if (!forceFresh) {
    const cached = cacheGet("auth:guest", 1800000);
    if (cached) return cached;
  }
  const url = API_BASE + "/api/v1/app/auth/guest";
  const attempts = [
    { method: "POST", body: {} },
    { method: "GET" },
  ];
  for (let i = 0; i < attempts.length; i++) {
    try {
      const r = fetchApi(url, referer, 8000, attempts[i]);
      const parsed = JSON.parse((r && r.body) || "{}");
      const token = extractToken(parsed);
      if (token) {
        cacheSet("auth:guest", token);
        return token;
      }
    } catch (e) { /* ignore */ }
  }
  return "";
}

// ---------- 媒体 URL 解析与域名放行 ----------

function unescapeJsonText(text) {
  return decode(String(text || ""))
    .replace(/\\\//g, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\u003d/gi, "=")
    .replace(/\\u002f/gi, "/")
    .replace(/\\u003f/gi, "?");
}

function normalizeMediaUrl(raw) {
  let u = unescapeJsonText(raw).trim().replace(/^["'`]+|["'`\\,}\])]+$/g, "");
  if (!u || RE_BAD_MEDIA.test(u)) return "";
  if (RE_ABS_HTTP.test(u)) return u;
  if (u.indexOf("//") === 0) return "https:" + u;
  if (u.indexOf("/") === 0) return API_BASE + u;
  return "";
}

function extractSignedTokenUrl(val) {
  const s = String(val || "").trim();
  if (!RE_SIGNED_TOKEN.test(s)) return "";
  const dot = s.indexOf(".");
  try {
    const payload = JSON.parse(base64DecodeUtf8(s.slice(0, dot)));
    if (payload && typeof payload.u === "string" && payload.u) {
      return API_BASE + "/api/v1/app/vod/source-playlist.m3u8?t=" + s;
    }
  } catch (e) { /* ignore */ }
  return "";
}

function pushUnique(list, seen, val) {
  if (!val || seen[val]) return;
  seen[val] = true;
  list.push(val);
}

function collectMediaFromNode(node, proxyUrls, directUrls, seenP, seenD, depth) {
  if (!node || depth > 8) return;
  if (typeof node === "string") {
    const s = node.trim();
    if (!s) return;
    if (RE_PROXY_PLAYLIST.test(s)) {
      pushUnique(proxyUrls, seenP, normalizeMediaUrl(s));
      return;
    }
    const tokenUrl = extractSignedTokenUrl(s);
    if (tokenUrl) {
      pushUnique(proxyUrls, seenP, tokenUrl);
      return;
    }
    if (RE_DIRECT_MEDIA.test(s)) {
      pushUnique(directUrls, seenD, normalizeMediaUrl(s));
    }
    return;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      collectMediaFromNode(node[i], proxyUrls, directUrls, seenP, seenD, depth + 1);
    }
    return;
  }
  if (typeof node === "object") {
    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (RE_SKIP_JSON_KEYS.test(k)) continue;
      collectMediaFromNode(node[k], proxyUrls, directUrls, seenP, seenD, depth + 1);
    }
  }
}

function extractBestMediaUrl(body) {
  if (!body) return "";
  const proxyUrls = [], directUrls = [];
  const seenP = {}, seenD = {};
  const trimmed = String(body).trim();
  if (trimmed.indexOf("{") === 0 || trimmed.indexOf("[") === 0) {
    try {
      const parsed = JSON.parse(trimmed);
      const root = (parsed && (parsed.data || parsed.result)) || parsed;
      collectMediaFromNode(root, proxyUrls, directUrls, seenP, seenD, 0);
    } catch (e) { /* ignore */ }
  }
  const cleaned = unescapeJsonText(body);
  let m;
  const reProxy = /(?:https?:\/\/[^\/\s"'<>\\]+)?\/[^\s"'<>\\]*source-playlist\.m3u8\?t=[A-Za-z0-9_.-]+/gi;
  while ((m = reProxy.exec(cleaned)) !== null) {
    pushUnique(proxyUrls, seenP, normalizeMediaUrl(m[0]));
  }
  const reTok = /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{12,}\b/g;
  while ((m = reTok.exec(cleaned)) !== null) {
    const tu = extractSignedTokenUrl(m[0]);
    if (tu) pushUnique(proxyUrls, seenP, tu);
  }
  const reAbs = /https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\,}\])]*)?/gi;
  while ((m = reAbs.exec(cleaned)) !== null) {
    const u = normalizeMediaUrl(m[0]);
    if (RE_PROXY_PLAYLIST.test(u)) pushUnique(proxyUrls, seenP, u);
    else pushUnique(directUrls, seenD, u);
  }
  return proxyUrls[0] || directUrls[0] || "";
}

function registerHostsFromM3u8Text(body) {
  if (!body || body.indexOf("#EXTM3U") < 0) return;
  const seenH = {};
  const reUrl = /https?:\/\/[^\/\s"'<>\\]+/gi;
  let um;
  while ((um = reUrl.exec(body)) !== null) {
    const h = hostnameOf(um[0]);
    if (h && !seenH[h]) {
      seenH[h] = true;
      registerHost(um[0]);
      if (Object.keys(seenH).length >= 6) break;
    }
  }
}

function preRegisterPlaylistHosts(mediaUrl, referer, prefetchedM3u8Body) {
  registerHost(mediaUrl);

  // 1. 注册签名参数 t 载荷里的上游域名
  if (RE_PROXY_PLAYLIST.test(mediaUrl)) {
    const m = /[?&]t=([A-Za-z0-9_-]+)/.exec(mediaUrl);
    if (m) {
      try {
        const payload = JSON.parse(base64DecodeUtf8(m[1]));
        if (payload && payload.u) registerHost(payload.u);
      } catch (e) { /* ignore */ }
    }
  }

  // 2. 预读 m3u8 清单，放行内部密钥与分片 CDN 域名（如 xj8.cdn-99.cc、v6.xbp866.com、98cdn.vip）
  if (!RE_M3U8_URL.test(mediaUrl)) return;
  if (prefetchedM3u8Body) {
    registerHostsFromM3u8Text(prefetchedM3u8Body);
    return;
  }
  try {
    const r = fetchApi(mediaUrl, referer, 5000);
    registerHostsFromM3u8Text((r && r.body) || "");
  } catch (e) { /* ignore */ }
}

function probeMediaLatency(mediaUrl, referer) {
  if (!RE_M3U8_URL.test(mediaUrl)) {
    return { ok: true, ms: 300, m3u8Body: "" };
  }
  const t0 = Date.now();
  try {
    const r = fetchApi(mediaUrl, referer, 3500);
    const body = (r && r.body) || "";
    const ms = Date.now() - t0;
    if (body.indexOf("#EXTM3U") >= 0) {
      return { ok: true, ms, m3u8Body: body };
    }
    return { ok: false, ms: 99999, m3u8Body: "" };
  } catch (e) {
    return { ok: false, ms: 99999, m3u8Body: "" };
  }
}

// ---------- 短视频详情与播放取链（/api/v1/app/short-video/{id}/play-url） ----------

function fetchShortVideoDetail(svId, forceFresh) {
  const cacheKey = "api:sv:" + svId;
  if (!forceFresh) {
    const cached = cacheGet(cacheKey, 60000);
    if (cached) return cached;
  }
  const url = API_BASE + "/api/v1/public/vod/short-videos/" + encodeURIComponent(svId);
  const res = fetchApi(url, BASE + "/short-video", 10000);
  const body = (res && res.body) || "";
  let root = null;
  try {
    const parsed = JSON.parse(body);
    root = unwrapShortRow((parsed && parsed.data) || parsed);
  } catch (e) { /* ignore */ }
  const out = { body, root };
  if (root) {
    cacheSet(cacheKey, out);
    cacheShortRow(svId, root);
  }
  return out;
}

function extractShortPlayNames(row) {
  const names = [];
  const seen = {};
  const add = (n) => {
    const s = String(n || "").trim();
    if (!s || seen[s]) return;
    seen[s] = true;
    names.push(s);
  };

  if (row && typeof row === "object") {
    const pu = row.play_urls || row.playUrls;
    if (Array.isArray(pu)) {
      for (let i = 0; i < pu.length; i++) {
        const item = pu[i];
        if (typeof item === "string") {
          if (!RE_ABS_HTTP.test(item) && item.length <= 24) add(item);
        } else if (item && typeof item === "object") {
          add(item.name || item.label || item.title);
        }
      }
    } else if (pu && typeof pu === "object") {
      const ks = Object.keys(pu);
      for (let i = 0; i < ks.length; i++) add(ks[i]);
    }
  }
  // 兜底常用名称（全集 / HD / 无 name）
  add("全集");
  add("HD");
  names.push("");
  return names;
}

function requestShortPlayUrl(svId, epName, referer, token) {
  const base = API_BASE + "/api/v1/app/short-video/" + encodeURIComponent(svId) + "/play-url";
  const url = epName ? (base + "?name=" + encodeURIComponent(epName)) : base;
  const res = fetchApi(url, referer, 8000, token ? { token } : undefined);
  const body = (res && res.body) || "";
  const mediaUrl = extractBestMediaUrl(body);
  return { url: mediaUrl, status: (res && res.status) || 0, body };
}

function resolveShortVideoMedia(id, referer) {
  const svId = id.slice("short-video/".length).split("/")[0];
  let row = getCachedShortRow(svId);
  if (!row) {
    try {
      const det = fetchShortVideoDetail(svId, false);
      if (det && det.root) row = det.root;
    } catch (e) { /* ignore */ }
  }

  const realId = String((row && (row.id || row.video_id)) || svId);
  const shortRef = BASE + "/short-video";
  let token = getGuestToken(shortRef, false);
  const playNames = extractShortPlayNames(row);

  let bestResult = null;
  let fallbackResult = null;
  let lastResp = "";

  // 检查列表项里是否已有现成的直链
  if (row) {
    const direct = extractBestMediaUrl(JSON.stringify(row));
    if (direct) {
      const p = probeMediaLatency(direct, shortRef);
      if (p.ok) bestResult = { url: direct, m3u8Body: p.m3u8Body };
      else fallbackResult = { url: direct, m3u8Body: "" };
    }
  }

  // 请求短视频真实取链接口：/api/v1/app/short-video/{id}/play-url?name=...
  if (!bestResult) {
    for (let i = 0; i < playNames.length; i++) {
      let res = requestShortPlayUrl(realId, playNames[i], shortRef, token);
      if (!res.url && (res.status === 401 || /401|unauthor|token/i.test(res.body))) {
        token = getGuestToken(shortRef, true);
        if (token) res = requestShortPlayUrl(realId, playNames[i], shortRef, token);
      }
      if (res.url) {
        const probe = probeMediaLatency(res.url, shortRef);
        if (!fallbackResult) fallbackResult = { url: res.url, m3u8Body: probe.m3u8Body };
        if (probe.ok) {
          bestResult = { url: res.url, m3u8Body: probe.m3u8Body };
          break;
        }
      } else if (res.body && !lastResp) {
        lastResp = res.body.replace(/\s+/g, " ").slice(0, 160);
      }
    }
  }

  const chosen = bestResult || fallbackResult;
  if (!chosen || !chosen.url) {
    throw new Error(sourceName + "短视频获取播放地址失败" + (lastResp ? (" | " + lastResp) : ""));
  }

  preRegisterPlaylistHosts(chosen.url, shortRef, chosen.m3u8Body);
  registerHost(API_BASE);
  registerHost(chosen.url);

  return host.finishMedia({
    url: chosen.url,
    referer: shortRef,
    headers: {
      Referer: shortRef,
      Origin: BASE,
      "User-Agent": UA,
    },
  });
}

// ---------- 长视频详情、测速优选线路与播放取链 ----------

function fetchMovieDetail(id, forceFresh) {
  const parts = String(id || "").split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const cacheKey = "api:movie:" + id;
  if (!forceFresh) {
    const cached = cacheGet(cacheKey, 60000);
    if (cached) return cached;
  }
  const url = API_BASE + "/api/v1/public/vod/movies/" + encodeURIComponent(parts[0]) + "/" + encodeURIComponent(parts.slice(1).join("/"));
  const res = fetchApi(url, BASE + "/" + id, 12000);
  const body = (res && res.body) || "";
  let root = null;
  try {
    const parsed = JSON.parse(body);
    root = (parsed && parsed.data) || parsed;
  } catch (e) { /* ignore */ }
  const out = { body, root };
  if (root) cacheSet(cacheKey, out);
  return out;
}

function getPlaylists(root) {
  if (!root || !Array.isArray(root.playlists)) return [];
  return root.playlists.filter((p) => p && Array.isArray(p.list) && p.list.length > 0);
}

function episodeTitle(item, idx) {
  if (item && typeof item === "object") {
    const t = item.name || item.title || item.label;
    if (t !== undefined && t !== null && String(t).trim()) {
      const s = String(t).trim();
      return /^\d+$/.test(s) ? ("第" + s + "集") : s;
    }
  }
  return "第" + (idx + 1) + "集";
}

function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");

  // 短视频详情独立分支
  if (isShortVideoId(id)) {
    const svId = id.slice("short-video/".length).split("/")[0];
    let row = getCachedShortRow(svId);
    if (!row || !extractShortCover(row)) {
      try {
        const det = fetchShortVideoDetail(svId, false);
        if (det && det.root) row = Object.assign({}, row || {}, det.root);
      } catch (e) { /* ignore */ }
    }
    const title = (row && (row.title || row.name || row.desc)) ? String(row.title || row.name || row.desc).trim() : ("短视频 " + svId);
    const cover = extractShortCover(row);
    const chapters = [{
      id: host.chapterId(id, "1-1"),
      source: host.source,
      title: "HD",
      currentEpisode: 1,
    }];
    const drama = {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title, name: title, channelName: sourceName, categoryName: "短视频",
      cover, coverUrl: cover, totalEpisode: 1, episodeCount: 1,
    };
    return { drama, chapters };
  }

  let title = id;
  let cover = "";
  let playlists = [];

  try {
    const apiData = fetchMovieDetail(id, false);
    const root = apiData && apiData.root;
    if (root && typeof root === "object") {
      playlists = getPlaylists(root);
      const vid = (root.video && typeof root.video === "object") ? root.video : root;
      if (vid && typeof vid === "object") {
        if (vid.title || vid.name) title = String(vid.title || vid.name).trim();
        const rawCover = vid.cover || vid.cover_url || vid.coverUrl || vid.poster || vid.pic || vid.thumb;
        if (rawCover) cover = normalizeCoverUrl(rawCover, API_BASE + "/");
      }
    }
  } catch (e) { /* 回退 HTML */ }

  if (!title || title === id || !cover) {
    try {
      const res = fetchHtmlDetail("/" + id, 12000);
      const html = res.body || "";
      if (!title || title === id) {
        const h1 = RE_H1.exec(html) || RE_TITLE_TAG.exec(html);
        if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;
      }
      if (!cover) {
        const og = RE_OG_IMG.exec(html) || RE_OG_IMG_ALT.exec(html);
        if (og) cover = normalizeCoverUrl(og[1], res.finalUrl);
      }
    } catch (e) { /* ignore */ }
  }

  let chapters = [];
  if (playlists.length > 0) {
    let maxIdx = 0;
    for (let i = 1; i < playlists.length; i++) {
      if (playlists[i].list.length > playlists[maxIdx].list.length) maxIdx = i;
    }
    const primary = playlists[maxIdx];
    if (primary.list.length > 1) {
      chapters = primary.list.map((epItem, idx) => ({
        id: host.chapterId(id, "0-" + (idx + 1)),
        source: host.source,
        title: episodeTitle(epItem, idx),
        currentEpisode: idx + 1,
      }));
    } else if (playlists.length > 1) {
      chapters = playlists.map((pl, pIdx) => ({
        id: host.chapterId(id, (pIdx + 1) + "-1"),
        source: host.source,
        title: pl.label || pl.from || ("线路" + (pIdx + 1)),
        currentEpisode: pIdx + 1,
      }));
    } else {
      chapters = [{
        id: host.chapterId(id, "1-1"),
        source: host.source,
        title: episodeTitle(primary.list[0], 0) || primary.label || "HD",
        currentEpisode: 1,
      }];
    }
  } else {
    chapters = [{ id: host.chapterId(id, "1-1"), source: host.source, title: "HD", currentEpisode: 1 }];
  }

  const drama = {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, totalEpisode: chapters.length, episodeCount: chapters.length,
  };
  return { drama, chapters };
}

function rankingPage(boardId, page) {
  if (page !== 1) return { items: [], hasMore: false, totalPages: 1 };
  const res = fetchHtmlDetail("/picks");
  const dramas = parseCards(res.body, "热门推荐", res.finalUrl);
  return {
    items: dramas.map((drama, index) => ({ rank: index + 1, drama, metric: "" })),
    hasMore: false, totalPages: 1,
  };
}

function extractTaskId(task) {
  if (!task) return "";
  if (task.sourceId) return String(task.sourceId).trim();
  if (task.drama && task.drama.sourceId) return String(task.drama.sourceId).trim();
  if (task.dramaId) {
    const raw = String(task.dramaId);
    return (raw.indexOf(":") >= 0 ? raw.split(":").slice(1).join(":") : raw).trim();
  }
  return "";
}

function requestPlayUrl(movieId, from, epName, referer, token) {
  const qCheck = "movie_id=" + encodeURIComponent(movieId) + (epName ? ("&name=" + encodeURIComponent(epName)) : "");
  try {
    fetchApi(API_BASE + "/api/v1/app/vod/play-check?" + qCheck, referer, 4000, token ? { token } : undefined);
  } catch (e) { /* 预检失败不阻断 */ }

  const qPlay = "movie_id=" + encodeURIComponent(movieId)
    + "&from=" + encodeURIComponent(from)
    + (epName ? ("&name=" + encodeURIComponent(epName)) : "")
    + "&progress=0";
  const res = fetchApi(API_BASE + "/api/v1/app/vod/play-url?" + qPlay, referer, 8000, token ? { token } : undefined);
  const body = (res && res.body) || "";
  const mediaUrl = extractBestMediaUrl(body);
  return { url: mediaUrl, status: (res && res.status) || 0, body };
}

function getCachedLineSpeed(from) {
  const entry = LINE_SPEED_CACHE[from];
  if (!entry || Date.now() - entry.ts > 600000) return null;
  return entry.ms;
}

function setCachedLineSpeed(from, ms) {
  if (!from) return;
  LINE_SPEED_CACHE[from] = { ms, ts: Date.now() };
}

function matchEpisodeInPlaylist(pl, epIdx, primaryName) {
  if (!pl || !Array.isArray(pl.list) || pl.list.length === 0) return null;
  if (primaryName) {
    for (let i = 0; i < pl.list.length; i++) {
      const it = pl.list[i];
      if (it && typeof it === "object" && String(it.name || "") === primaryName) return it;
    }
  }
  return pl.list[epIdx] || null;
}

function resolveMedia(task) {
  const id = extractTaskId(task);
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");
  const referer = BASE + "/" + id;

  // 短视频独立解析分支
  if (isShortVideoId(id)) {
    return resolveShortVideoMedia(id, referer);
  }

  const chap = String((task && (task.chapterId || (task.chapter && task.chapter.id))) || "");
  const cm = /(?:^|:)(\d+)-(\d+)$/.exec(chap);
  const rawLineNum = cm ? Number(cm[1]) : 0;
  const epIdx = cm ? Math.max(0, Number(cm[2]) - 1) : ((task && task.index) || 0);

  const apiData = fetchMovieDetail(id, false);
  const root = apiData && apiData.root;
  const playlists = getPlaylists(root);
  const movieId = root && root.video && root.video.id ? String(root.video.id) : "";

  if (!movieId || playlists.length === 0) {
    throw new Error(sourceName + "未获取到影片线路信息");
  }

  let maxIdx = 0;
  for (let i = 1; i < playlists.length; i++) {
    if (playlists[i].list.length > playlists[maxIdx].list.length) maxIdx = i;
  }
  const baseLine = (rawLineNum > 0 && playlists[rawLineNum - 1]) ? playlists[rawLineNum - 1] : playlists[maxIdx];
  const baseEp = baseLine.list[epIdx] || baseLine.list[0];
  const primaryName = (baseEp && typeof baseEp === "object" && baseEp.name) ? String(baseEp.name) : "";

  const candidates = [];
  for (let i = 0; i < playlists.length; i++) {
    const pl = playlists[i];
    const epItem = matchEpisodeInPlaylist(pl, epIdx, primaryName);
    if (epItem) {
      candidates.push({ pl, epItem, lineNum: i + 1, from: String(pl.from || "") });
    }
  }
  if (candidates.length === 0) {
    candidates.push({ pl: baseLine, epItem: baseEp, lineNum: maxIdx + 1, from: String(baseLine.from || "") });
  }

  const manualPick = rawLineNum > 1;
  const shouldRace = !manualPick && candidates.length > 1;
  let allBenchmarked = true;
  for (let i = 0; i < candidates.length && i < 3; i++) {
    if (getCachedLineSpeed(candidates[i].from) === null) {
      allBenchmarked = false;
      break;
    }
  }

  if (manualPick) {
    candidates.sort((a, b) => (a.lineNum === rawLineNum ? -1 : (b.lineNum === rawLineNum ? 1 : 0)));
  } else if (allBenchmarked) {
    candidates.sort((a, b) => (getCachedLineSpeed(a.from) || 99999) - (getCachedLineSpeed(b.from) || 99999));
  }

  let token = getGuestToken(referer, false);
  let bestResult = null;
  let lastResp = "";

  const fetchCandidate = (cand) => {
    let url = "";
    if (typeof cand.epItem === "object" && cand.epItem.url) {
      url = extractBestMediaUrl(String(cand.epItem.url));
    }
    if (!url && cand.from) {
      const epName = (typeof cand.epItem === "object" && cand.epItem.name) ? String(cand.epItem.name) : primaryName;
      let res = requestPlayUrl(movieId, cand.from, epName, referer, token);
      if (!res.url && (res.status === 401 || /401|unauthor|token/i.test(res.body))) {
        token = getGuestToken(referer, true);
        if (token) res = requestPlayUrl(movieId, cand.from, epName, referer, token);
      }
      url = res.url;
      if (!url && res.body && !lastResp) {
        lastResp = res.body.replace(/\s+/g, " ").slice(0, 180);
      }
    }
    if (!url) return null;
    const probe = probeMediaLatency(url, referer);
    setCachedLineSpeed(cand.from, probe.ok ? probe.ms : 99999);
    return { url, ok: probe.ok, ms: probe.ms, m3u8Body: probe.m3u8Body, from: cand.from };
  };

  if (shouldRace && !allBenchmarked) {
    let fallbackResult = null;
    for (let i = 0; i < candidates.length && i < 3; i++) {
      const r = fetchCandidate(candidates[i]);
      if (!r) continue;
      if (!fallbackResult) fallbackResult = r;
      if (r.ok && (!bestResult || r.ms < bestResult.ms)) {
        bestResult = r;
      }
    }
    if (!bestResult) bestResult = fallbackResult;
  } else {
    let fallbackResult = null;
    for (let i = 0; i < candidates.length; i++) {
      const r = fetchCandidate(candidates[i]);
      if (!r) continue;
      if (!fallbackResult) fallbackResult = r;
      if (r.ok) {
        bestResult = r;
        break;
      }
    }
    if (!bestResult) bestResult = fallbackResult;
  }

  if (!bestResult || !bestResult.url) {
    throw new Error(sourceName + "获取播放地址失败" + (lastResp ? (" | " + lastResp) : ""));
  }

  preRegisterPlaylistHosts(bestResult.url, referer, bestResult.m3u8Body);
  registerHost(API_BASE);
  registerHost(bestResult.url);

  return host.finishMedia({
    url: bestResult.url,
    referer,
    headers: {
      Referer: referer,
      Origin: BASE,
      "User-Agent": UA,
    },
  });
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia, rankingPage };
