"use strict";
// 预编译常用正则（放顶层避免 TDZ 报错）
const RE_HOST = /^https?:\/\/([^\/:?#]+)/i;
const RE_ABS_HTTP = /^https?:\/\//i;
const RE_ORIGIN = /^https?:\/\/[^/]+/i;
const RE_BAD_MEDIA = /vod\.jpg|preview|trailer|poster|thumb|\.(?:jpg|jpeg|png|gif|webp|css|js)(?:\?|$)/i;
const RE_DIRECT_MEDIA = /\.(?:m3u8|mp4|flv|webm)(?:\?|$)/i;
const RE_H1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i;
const RE_TITLE_TAG = /<title>([^<]+)<\/title>/i;
const RE_OG_IMG = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i;
const RE_OG_IMG_ALT = /content=["']([^"']+)["'][^>]+property=["']og:image["']/i;
const RE_LIB_JS = /(?:jquery|hls(?:\.min)?|dplayer(?:\.min)?|artplayer|flv|mui|bootstrap|layui|p2p|video(?:\.min)?|swiper|axios)\.js/i;

// KANAV (kanav.ad, MacCMS) 站源：追踪 dplayer-dm.html 签名逻辑
const sourceName = "KANAV";
const BASES = ["https://kanav.ad", "https://m1.kanav.fun", "https://kanav.mom"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

const CATEGORIES = [
  { id: "featured", name: "精选视频" },
  { id: "1", name: "中文字幕" }, { id: "2", name: "日韩有码" }, { id: "3", name: "日韩无码" },
  { id: "4", name: "国产AV" }, { id: "22", name: "流出自拍" }, { id: "20", name: "动漫番剧" },
  { id: "30", name: "自拍泄密" }, { id: "31", name: "探花约炮" }, { id: "32", name: "主播录制" },
  { id: "25", name: "里番" }, { id: "26", name: "泡面番" }, { id: "27", name: "Motion Anime" },
  { id: "28", name: "3D动画" }, { id: "29", name: "同人作品" },
];

const PAGE_CACHE = {};
const PAGE_CACHE_KEYS = [];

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
    while (PAGE_CACHE_KEYS.length > 12) {
      delete PAGE_CACHE[PAGE_CACHE_KEYS.shift()];
    }
  }
  PAGE_CACHE[key] = { val, ts: Date.now() };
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
  if (!h || h.indexOf("kanav.") >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* ignore */ }
}

function fetchHtmlDetail(path) {
  let lastError = null;
  const ordered = [BASE].concat(BASES.filter((b) => b !== BASE));
  for (let i = 0; i < ordered.length; i++) {
    const base = ordered[i];
    try {
      const reqUrl = RE_ABS_HTTP.test(path) ? path : (base + path);
      const response = host.fetchText({
        url: reqUrl,
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "zh-CN,zh;q=0.9",
          Referer: base + "/",
        },
        timeoutMs: 18000,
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

function fetchUrlDetail(url, referer) {
  registerHost(url);
  const response = host.fetchText({
    url: url,
    headers: {
      "User-Agent": UA,
      Accept: "*/*",
      "Accept-Language": "zh-CN,zh;q=0.9",
      Referer: referer || (BASE + "/"),
    },
    timeoutMs: 18000,
    followRedirects: true,
  });
  if (typeof response === "string") return { body: response, finalUrl: url };
  const finalUrl = (response && (response.finalUrl || response.url)) || url;
  registerHost(finalUrl);
  return {
    body: (response && response.body) || "",
    finalUrl,
  };
}

function decode(text) {
  if (!text || text.indexOf("&") < 0) return String(text || "");
  return String(text)
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}

function decodeEscaped(str) {
  let s = String(str || "");
  if (s.indexOf("%u") >= 0) {
    s = s.replace(/%u([0-9a-fA-F]{4})/g, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
  }
  try {
    return decodeURIComponent(s);
  } catch (e) {
    return s.replace(/%([0-9a-fA-F]{2})/g, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
  }
}

function base64DecodeUtf8(str) {
  const s = String(str || "").replace(/\s+/g, "");
  if (!s) return "";
  if (typeof host.base64Decode === "function" && typeof host.utf8Decode === "function") {
    try {
      return host.utf8Decode(host.base64Decode(s));
    } catch (e) { /* 回退纯 JS */ }
  }
  const norm = s.replace(/-/g, "+").replace(/_/g, "/");
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let i = 0; i < norm.length; i += 4) {
    const c1 = chars.indexOf(norm[i]);
    const c2 = chars.indexOf(norm[i + 1]);
    const c3 = norm[i + 2] && norm[i + 2] !== "=" ? chars.indexOf(norm[i + 2]) : -1;
    const c4 = norm[i + 3] && norm[i + 3] !== "=" ? chars.indexOf(norm[i + 3]) : -1;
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

function parseCards(html, categoryName, baseUrl) {
  const items = [], seen = {};
  const re = /\/vod\/play\/id\/(\d+)\/sid\/\d+\/nid\/\d+\.html/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1];
    if (seen[id]) continue;
    const windowHtml = html.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const ds = /data-original=["']([^"']+)["']/i.exec(img[0])
        || /data-src=["']([^"']+)["']/i.exec(img[0])
        || /src=["']([^"']+)["']/i.exec(img[0]);
      cover = absolute(ds ? ds[1] : "", baseUrl);
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? decode(a[1]).trim() : "";
    }
    if (!title) {
      const t = /title=["']([^"']+)["']/i.exec(windowHtml);
      title = t ? decode(t[1]).trim() : id;
    }
    const drama = {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "", cover, coverUrl: cover,
      totalEpisode: 1, episodeCount: 1,
    };
    seen[id] = drama;
    items.push(drama);
  }
  return items;
}

function extractPlayPaths(html, id) {
  const paths = [], seen = {};
  const re = /<a\b[^>]*href=["']([^"']*\/vod\/play\/id\/(\d+)\/sid\/(\d+)\/nid\/(\d+)\.html)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html || "")) !== null) {
    if (id && m[2] !== String(id)) continue;
    const path = "/index.php/vod/play/id/" + m[2] + "/sid/" + m[3] + "/nid/" + m[4] + ".html";
    if (seen[path]) continue;
    seen[path] = true;
    const label = stripTags(m[5]);
    paths.push({
      path,
      sid: m[3],
      nid: m[4],
      title: label && label.length <= 20 ? label : ("线路" + (paths.length + 1)),
    });
  }
  return paths;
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

function catalogPage(page, category) {
  const key = typeof category === "object" && category
    ? String(category.id || category.name || "").trim()
    : String(category || "").trim();
  const entry = CATEGORIES.filter((c) => c.id === key || c.name === key)[0] || CATEGORIES[0];
  if (entry.id === "featured") {
    if (page > 1) return { items: [], hasMore: false };
    const res = fetchHtmlDetail("/");
    const start = res.body.indexOf("精选视频");
    const section = start >= 0 ? res.body.slice(start, start + 60000) : res.body;
    const items = parseCards(section, entry.name, res.finalUrl).slice(0, 24);
    return { items, hasMore: false };
  }
  const path = "/index.php/vod/type/id/" + entry.id + (page > 1 ? "/page/" + page : "") + ".html";
  const res = fetchHtmlDetail(path);
  const items = parseCards(res.body, entry.name, res.finalUrl);
  return { items, hasMore: items.length >= 24 };
}

function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = page > 1
    ? "/index.php/vod/search/page/" + page + "/wd/" + encodeURIComponent(q) + ".html"
    : "/index.php/vod/search.html?wd=" + encodeURIComponent(q);
  const res = fetchHtmlDetail(path);
  const items = parseCards(res.body, "", res.finalUrl);
  return { items, hasMore: items.length >= 24 };
}

function fetchPlayPage(playPath, forceFresh) {
  if (!forceFresh) {
    const cached = cacheGet(playPath, 120000);
    if (cached && cached.body) return cached;
  }
  const res = fetchHtmlDetail(playPath);
  if (res && res.body && res.body.length > 500) {
    cacheSet(playPath, res);
  }
  return res;
}

function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const playPath = "/index.php/vod/play/id/" + encodeURIComponent(id) + "/sid/1/nid/1.html";
  const res = fetchPlayPage(playPath, false);
  const html = res.body;

  let title = id;
  const h1 = RE_H1.exec(html) || RE_TITLE_TAG.exec(html);
  if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;

  let cover = "";
  const og = RE_OG_IMG.exec(html) || RE_OG_IMG_ALT.exec(html);
  if (og) cover = absolute(og[1], res.finalUrl);

  const playLinks = extractPlayPaths(html, id);
  const chapters = playLinks.length > 1
    ? playLinks.map((p, idx) => ({
        id: host.chapterId(id, p.sid + "-" + p.nid),
        source: host.source,
        title: p.title,
        currentEpisode: idx + 1,
      }))
    : [{ id: host.chapterId(id, "1-1"), source: host.source, title: "HD", currentEpisode: 1 }];

  const drama = {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, totalEpisode: chapters.length, episodeCount: chapters.length,
  };
  return { drama, chapters };
}

function rankingPage(boardId, page) {
  if (page !== 1) return { items: [], hasMore: false, totalPages: 1 };
  const res = fetchHtmlDetail("/index.php/label/hot.html");
  const dramas = parseCards(res.body, "热门影片", res.finalUrl);
  return {
    items: dramas.map((drama, index) => ({ rank: index + 1, drama, metric: "" })),
    hasMore: false, totalPages: 1,
  };
}

// ---------- 解析 player_aaaa 与追踪 dplayer-dm.html 加签逻辑 ----------

function isDirectMedia(u) {
  return RE_DIRECT_MEDIA.test(String(u || "").trim()) && !RE_BAD_MEDIA.test(u || "");
}

function extractJsonObject(text, startIdx) {
  const openIdx = text.indexOf("{", startIdx);
  if (openIdx < 0) return null;
  let depth = 0, inStr = false, quote = "", escaped = false;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) inStr = false;
    } else {
      if (ch === '"' || ch === "'") { inStr = true; quote = ch; }
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(text.slice(openIdx, i + 1)); } catch (e) { return null; }
        }
      }
    }
  }
  return null;
}

function parsePlayerInfo(html) {
  const m = /(?:var\s+)?(?:player_aaaa|player_data)\s*=\s*/i.exec(html || "");
  if (!m) return null;
  const obj = extractJsonObject(html, m.index + m[0].length);
  let rawUrl = "", encrypt = 0, from = "";
  if (obj && typeof obj === "object") {
    rawUrl = obj.url || "";
    encrypt = Number(obj.encrypt) || 0;
    from = obj.from || "";
  }
  if (!rawUrl) return null;

  let u = String(rawUrl).replace(/\\\//g, "/").trim();
  if (encrypt === 1) {
    u = decodeEscaped(u);
  } else if (encrypt === 2) {
    u = decodeEscaped(base64DecodeUtf8(u));
  } else {
    for (let i = 0; i < 3 && u && !RE_ABS_HTTP.test(u) && u.indexOf("/") !== 0; i++) {
      if (/^https?%3A%2F%2F/i.test(u)) {
        u = decodeEscaped(u);
        continue;
      }
      const dec = decodeEscaped(base64DecodeUtf8(u));
      if (!dec || dec === u) break;
      u = dec;
    }
  }
  u = decode(u).replace(/\\\//g, "/").trim();
  return { url: u, from, encrypt };
}

function extractSignedM3u8FromText(text) {
  if (!text) return "";
  const cleaned = decode(text).replace(/\\\//g, "/");
  const m = /https?:\/\/[^\s"'<>\\)]+\.m3u8\?[^\s"'<>\\)]*token=[^\s"'<>\\)]+/i.exec(cleaned);
  return m ? m[0] : "";
}

function inspectPlayerPage(from, rawMediaUrl, pageUrl) {
  const name = (from && /^[a-zA-Z0-9_-]+$/.test(from)) ? from : "dplayer";
  let iframePath = "/static/player/cj/dplayer-dm.html";
  try {
    const jsRes = fetchHtmlDetail("/static/player/" + name + ".js");
    const pm = /(\/static\/player\/[^'"\s<>]+\.html)/i.exec(jsRes.body || "");
    if (pm) iframePath = pm[1];
  } catch (e) { /* use default */ }

  const iframeRes = fetchHtmlDetail(iframePath);
  const html = iframeRes.body || "";

  // 收集内联脚本与非库外部脚本
  const inlineScripts = [];
  const customJsUrls = [];
  const scRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = scRe.exec(html)) !== null) {
    const attrs = m[1] || "";
    const body = (m[2] || "").trim();
    const srcM = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (srcM) {
      const jsUrl = absolute(srcM[1], iframeRes.finalUrl);
      if (!RE_LIB_JS.test(jsUrl)) customJsUrls.push(jsUrl);
    } else if (body) {
      inlineScripts.push(body);
    }
  }

  let allCode = inlineScripts.join("\n;\n");

  // 尝试自动发现类似 /api/... 或 ...php?url= 的签名接口并直接请求
  const apiPatterns = [
    /["']((?:https?:\/\/[^"'\s]+)?\/[^"'\s]*(?:sign|token|play|auth|key|url|m3u8)[^"'\s]*?(?:\?[^"'\s]*=|\/))["']\s*\+/gi,
    /fetch\s*\(\s*["']([^"'\s]+)["']/gi,
    /\$\.(?:get|getJSON|post)\s*\(\s*["']([^"'\s]+)["']/gi,
    /url\s*:\s*["']([^"'\s]*(?:api|sign|token|php)[^"'\s]*)["']/gi,
  ];
  for (let i = 0; i < apiPatterns.length; i++) {
    let am;
    while ((am = apiPatterns[i].exec(allCode)) !== null) {
      const ep = am[1];
      if (!ep || /\.js(?:\?|$)|\.css(?:\?|$)/i.test(ep)) continue;
      const baseEp = absolute(ep, iframeRes.finalUrl);
      const tryUrl = /[=?]$/.test(baseEp)
        ? (baseEp + encodeURIComponent(rawMediaUrl))
        : (baseEp + (baseEp.indexOf("?") >= 0 ? "&" : "?") + "url=" + encodeURIComponent(rawMediaUrl));
      try {
        const apiRes = fetchUrlDetail(tryUrl, iframeRes.finalUrl);
        const signed = extractSignedM3u8FromText(apiRes.body);
        if (signed) return { signedUrl: signed, diag: "" };
        const tokM = /["']token["']\s*:\s*["']([^"']+)["'][\s\S]{0,120}["']expires["']\s*:\s*["']?(\d+)["']?/i.exec(apiRes.body || "");
        if (tokM) {
          const sep = rawMediaUrl.indexOf("?") >= 0 ? "&" : "?";
          return { signedUrl: rawMediaUrl + sep + "token=" + tokM[1] + "&expires=" + tokM[2], diag: "" };
        }
      } catch (e) { /* continue */ }
    }
  }

  // 如果有自定义外部 JS（且内联脚本没看到 token/expires），一并拉取查看
  let extSnippet = "";
  for (let i = 0; i < customJsUrls.length && i < 3; i++) {
    try {
      const r = fetchUrlDetail(customJsUrls[i], iframeRes.finalUrl);
      const b = r.body || "";
      const kw = /token|expires|sign|hmac|sha256|md5|11yun|fetch|ajax|PlayUrl/i.exec(b);
      if (kw) {
        const st = Math.max(0, kw.index - 80);
        extSnippet = "[" + customJsUrls[i].split("/").pop() + "] " + b.slice(st, st + 360).replace(/\s+/g, " ");
        break;
      }
    } catch (e) { /* continue */ }
  }

  // 截取内联脚本中最关键的签名/取链片段，压缩空格确保手机一屏完整显示
  const compact = allCode.replace(/\s+/g, " ").trim();
  const kwM = /token|expires|sign|hmac|sha256|md5|11yun|fetch|ajax|PlayUrl|player_aaaa/i.exec(compact);
  let inlineClip = "";
  if (kwM) {
    const start = Math.max(0, kwM.index - 80);
    inlineClip = compact.slice(start, start + 460);
  } else {
    inlineClip = compact.slice(0, 460);
  }

  const jsNames = customJsUrls.map((u) => u.split("/").pop()).join(",");
  const diag = "JS[" + (jsNames || "none") + "] " + (extSnippet || inlineClip || html.replace(/\s+/g, " ").slice(0, 420));
  return { signedUrl: "", diag };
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

function resolveMedia(task) {
  const id = extractTaskId(task);
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");

  const chap = String((task && (task.chapterId || (task.chapter && task.chapter.id))) || "");
  const cm = /(?:^|:)(\d+)-(\d+)$/.exec(chap);
  const playPath = cm
    ? ("/index.php/vod/play/id/" + id + "/sid/" + cm[1] + "/nid/" + cm[2] + ".html")
    : ("/index.php/vod/play/id/" + id + "/sid/1/nid/1.html");

  const pageRes = fetchPlayPage(playPath, false);
  const info = parsePlayerInfo(pageRes.body);
  if (!info || !info.url) {
    throw new Error(sourceName + "未找到播放地址");
  }

  const rawUrl = absolute(info.url, pageRes.finalUrl);
  registerHost(rawUrl);

  // 如果已经自带 token 或不是 11yun.space，直接播放
  if (hostnameOf(rawUrl).indexOf("11yun.space") < 0 || /[?&]token=/i.test(rawUrl)) {
    return host.finishMedia({ url: rawUrl });
  }

  // 追踪 dplayer-dm.html 获取签名链接或提取签名算法代码
  const res = inspectPlayerPage(info.from, rawUrl, pageRes.finalUrl);
  if (res.signedUrl) {
    registerHost(res.signedUrl);
    return host.finishMedia({ url: res.signedUrl });
  }

  throw new Error(res.diag);
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia, rankingPage };
