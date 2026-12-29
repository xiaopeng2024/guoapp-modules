"use strict";
// 橘子短剧 (8juzi.cc, MacCMS) 站源:HTML 解析 + iframe 跟随。
const sourceName = "橘子短剧";
const BASES = ["https://8juzi.cc"];
const BASE_HOSTS = BASES.map(hostnameOf);
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "hot", name: "热播榜", path: "/index.php/vod/type/id/1/by/hits.html", pagePath: "/duanju/{page}/?by=hits" },
  { id: "newest", name: "最新上架", path: "/index.php/vod/search.html", pagePath: "/index.php/vod/search/page/{page}.html" },
  { id: "duanju", name: "AI成人短剧", path: "/duanju/", pagePath: "/duanju/{page}/" },
  { id: "manju", name: "AI成人漫剧", path: "/manju/", pagePath: "/manju/{page}/" },
  { id: "juji", name: "AI剧集", path: "/juji/", pagePath: "/juji/{page}/" },
  { id: "madou", name: "麻豆传媒", path: "/madou/", pagePath: "/madou/{page}/" },
  { id: "jingxuan", name: "精选短剧", path: "/duanju/?level=8", pagePath: "/duanju/{page}/?level=8" },
];

function hostnameOf(url) {
  const m = /^https?:\/\/([^\/:?#]+)/i.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}

function registerHost(url) {
  const h = hostnameOf(url);
  if (!h || BASE_HOSTS.indexOf(h) >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function fetchHtml(path) {
  let lastError = null;
  const ordered = [BASE].concat(BASES.filter((b) => b !== BASE));
  for (let attempt = 0; attempt < 2; attempt++)
  for (const base of ordered) {
    try {
      const response = host.fetchText({
        url: base + path,
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", Referer: base + "/" },
        timeoutMs: 12000, followRedirects: true,
      });
      BASE = base;
      return typeof response === "string" ? response : ((response && response.body) || "");
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "请求失败");
}

function fetchUrlDetail(url, referer) {
  registerHost(url);
  const response = host.fetchText({
    url: url,
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      Referer: referer || (BASE + "/"),
    },
    timeoutMs: 12000, followRedirects: true,
  });
  if (typeof response === "string") return { body: response, finalUrl: url };
  return {
    body: (response && response.body) || "",
    finalUrl: (response && (response.finalUrl || response.url)) || url,
  };
}

function decode(text) {
  return String(text || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}

function decodeEscaped(str) {
  let s = String(str || "");
  s = s.replace(/%u([0-9a-fA-F]{4})/g, function (_, hex) {
    return String.fromCharCode(parseInt(hex, 16));
  });
  try {
    return decodeURIComponent(s);
  } catch (e) {
    return s.replace(/%([0-9a-fA-F]{2})/g, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
  }
}

function base64Decode(str) {
  const s = String(str || "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!s) return "";
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let i = 0; i < s.length; i += 4) {
    const c1 = chars.indexOf(s[i]);
    const c2 = chars.indexOf(s[i + 1]);
    const c3 = s[i + 2] && s[i + 2] !== "=" ? chars.indexOf(s[i + 2]) : -1;
    const c4 = s[i + 3] && s[i + 3] !== "=" ? chars.indexOf(s[i + 3]) : -1;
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
  if (ref.indexOf("//") === 0) return "https:" + ref;
  if (/^https?:\/\//i.test(ref)) return ref;
  const originBase = baseUrl || (BASE + "/");
  try { return host.resolveUrl(originBase, ref); } catch (e) {
    const origin = /^https?:\/\/[^/]+/i.exec(originBase);
    if (ref.indexOf("/") === 0 && origin) return origin[0] + ref;
    return originBase.replace(/\/[^/]*$/, "/") + ref;
  }
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /(?:href=["'](?:\/index\.php\/vod\/(?:detail|play)\/id\/(\d+)(?:\/sid\/\d+\/nid\/\d+)?\.html|\/detail\/(\d+)\/?)["'][^>]*class=["'][^"']*(?:img-box|nf-card)|class=["'][^"']*nf-card[^"']*["']\s+href=["']\/detail\/(\d+)\/?["'])/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1] || m[2] || m[3];
    if (seen[id]) continue;
    const windowHtml = html.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const src = /data-(?:hg)?src=["']([^"']+)["']/i.exec(img[0]) || /src=["']([^"']+)["']/i.exec(img[0]);
      cover = absolute(src ? src[1] : "");
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? decode(a[1]).trim() : "";
    }
    if (!cover) continue;
    if (!title || title === id) {
      const t = /title=["']([^"']+)["']/i.exec(windowHtml);
      if (t) title = decode(t[1]).trim();
    }
    if (!title) title = id;
    const badge = /更新至0?(\d+)集/.exec(windowHtml);
    const epCount = badge ? Number(badge[1]) : 1;
    const drama = {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "", cover, coverUrl: cover,
      totalEpisode: epCount, episodeCount: epCount, remark: epCount > 1 ? "更新至" + epCount + "集" : "",
    };
    seen[id] = drama;
    items.push(drama);
  }
  return items;
}

function extractPlayPaths(html, id) {
  const paths = [], seen = {};
  const re = /<a\b[^>]*href=["']((?:\/index\.php\/vod\/play\/id\/(\d+)\/sid\/(\d+)\/nid\/(\d+)\.html)|\/play\/(\d+)\/(\d+)\/(\d+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const vid = m[2] || m[5];
    if (id && vid !== String(id)) continue;
    const path = "/index.php/vod/play/id/" + vid + "/sid/" + (m[3] || m[6]) + "/nid/" + (m[4] || m[7]) + ".html";
    if (seen[path]) continue;
    seen[path] = true;
    const label = stripTags(m[8]);
    paths.push({
      path,
      sid: m[3] || m[6],
      nid: m[4] || m[7],
      title: label && label.length <= 20 ? label : ("线路" + (paths.length + 1)),
    });
  }
  if (!paths.length) {
    const re2 = /\/index\.php\/vod\/play\/id\/(\d+)\/sid\/(\d+)\/nid\/(\d+)\.html/gi;
    while ((m = re2.exec(html)) !== null) {
      if (id && m[1] !== String(id)) continue;
      const path = m[0];
      if (seen[path]) continue;
      seen[path] = true;
      paths.push({
        path,
        sid: m[2],
        nid: m[3],
        title: "线路" + (paths.length + 1),
      });
    }
  }
  return paths;
}

function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  if (page > 1 && !entry.pagePath) return { items: [], hasMore: false };
  const path = page > 1 ? entry.pagePath.replace("{page}", page) : entry.path;
  let html = fetchHtml(path);
  if (entry.section) {
    const start = html.indexOf(entry.section);
    if (start >= 0) html = html.slice(start, start + 80000);
  }
  const items = parseCards(html, entry.name);
  return { items: entry.section ? items.slice(0, 24) : items, hasMore: !!entry.pagePath && items.length >= 10 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = page > 1
    ? "/index.php/vod/search/page/" + page + "/wd/" + encodeURIComponent(q) + ".html"
    : "/index.php/vod/search/wd/" + encodeURIComponent(q) + ".html";
  const items = parseCards(fetchHtml(path), "");
  return { items, hasMore: items.length >= 10 };
}

function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/index.php/vod/detail/id/" + encodeURIComponent(id) + ".html");
  let title = id;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || /<title>([^<]+)<\/title>/i.exec(html);
  if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;
  let cover = "";
  const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (og) cover = absolute(og[1]);
  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();

  const playLinks = extractPlayPaths(html, id);
  const chapters = playLinks.length
    ? playLinks.map((p, idx) => ({
        id: host.chapterId(id, p.sid + "-" + p.nid),
        source: host.source,
        title: playLinks.length === 1 ? "HD" : p.title,
        currentEpisode: idx + 1,
      }))
    : [{ id: host.chapterId(id, "1-1"), source: host.source, title: "HD", currentEpisode: 1 }];

  const drama = {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, desc, intro: desc, description: desc,
    totalEpisode: chapters.length, episodeCount: chapters.length,
  };
  return { drama, chapters };
}

function isBadMediaUrl(u) {
  return /vod\.jpg|preview|trailer|poster|thumb|\.(?:jpg|jpeg|png|gif|webp|css|js)(?:\?|$)/i.test(u || "");
}

function isDirectMedia(u) {
  return /\.(?:m3u8|mp4|flv|webm)(?:\?|$)/i.test(String(u || "").trim()) && !isBadMediaUrl(u);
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
  } else {
    const slice = html.slice(m.index, m.index + 8000);
    const um = /["']url["']\s*:\s*["']([^"']+)["']/i.exec(slice);
    const em = /["']encrypt["']\s*:\s*["']?(\d+)["']?/i.exec(slice);
    const fm = /["']from["']\s*:\s*["']([^"']*)["']/i.exec(slice);
    rawUrl = um ? um[1] : "";
    encrypt = em ? Number(em[1]) : 0;
    from = fm ? fm[1] : "";
  }
  if (!rawUrl) return null;
  let url = String(rawUrl).replace(/\\\//g, "/").trim();
  if (encrypt === 1) {
    url = decodeEscaped(url);
  } else if (encrypt === 2) {
    url = decodeEscaped(base64Decode(url));
  } else if (/^https?%3A%2F%2F/i.test(url)) {
    url = decodeEscaped(url);
  } else if (!/^https?:\/\//i.test(url) && url.indexOf("/") !== 0 && /^[A-Za-z0-9+/=_-]{16,}$/.test(url)) {
    const b64 = decodeEscaped(base64Decode(url));
    if (/^https?:\/\//i.test(b64) || /\.(?:m3u8|mp4)/i.test(b64)) url = b64;
  }
  url = decode(url).replace(/\\\//g, "/").trim();
  return { url, from, encrypt };
}

function findMedia(html, baseUrl) {
  if (!html) return "";
  const text = decode(html)
    .replace(/\\u002f/gi, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\u003d/gi, "=")
    .replace(/\\u003f/gi, "?")
    .replace(/\\\\\//g, "/")
    .replace(/\\\//g, "/");

  const patterns = [
    /https?:\/\/[^\s"'<>\\)\]}]+\.m3u8(?:\?[^\s"'<>\\)\]}]*)?/gi,
    /https?:\/\/[^\s"'<>\\)\]}]+\.mp4(?:\?[^\s"'<>\\)\]}]*)?/gi,
    /\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<>\\)\]}]+\.m3u8(?:\?[^\s"'<>\\)\]}]*)?/gi,
    /\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<>\\)\]}]+\.mp4(?:\?[^\s"'<>\\)\]}]*)?/gi,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const candidate = absolute(m[0], baseUrl);
      if (isBadMediaUrl(candidate)) continue;
      return candidate;
    }
  }

  const encPatterns = [
    /https?%3A%2F%2F[^\s"'<>\\&]+?\.m3u8(?:%3F[^\s"'<>\\&]*)?/gi,
    /https?%3A%2F%2F[^\s"'<>\\&]+?\.mp4(?:%3F[^\s"'<>\\&]*)?/gi,
  ];
  for (const re of encPatterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const candidate = decodeEscaped(m[0]);
      if (/^https?:\/\//i.test(candidate) && !isBadMediaUrl(candidate)) return candidate;
    }
  }

  const relPatterns = [
    /["'](\/[^\s"'<>\\]+\.m3u8(?:\?[^\s"'<>\\]*)?)["']/gi,
    /["'](\/[^\s"'<>\\]+\.mp4(?:\?[^\s"'<>\\]*)?)["']/gi,
  ];
  for (const re of relPatterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const candidate = absolute(m[1], baseUrl);
      if (!isBadMediaUrl(candidate)) return candidate;
    }
  }

  const videoTag = /<(?:video|source)\b[^>]*\bsrc=["']([^"']+)["']/gi;
  let vm;
  while ((vm = videoTag.exec(text)) !== null) {
    const candidate = absolute(vm[1], baseUrl);
    if (/^https?:\/\//i.test(candidate) && !isBadMediaUrl(candidate)) return candidate;
  }

  return "";
}

function extractIframes(html, baseUrl) {
  const urls = [], seen = {};
  const re = /<iframe\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = re.exec(html || "")) !== null) {
    const raw = decode(m[1]).trim();
    if (!raw || /^(?:about:|javascript:|data:)/i.test(raw)) continue;
    const u = absolute(raw, baseUrl);
    if (!u || seen[u]) continue;
    if (/googlesyndication|doubleclick|adservice|\/ads?\//i.test(u)) continue;
    seen[u] = true;
    urls.push(u);
  }
  return urls;
}

function resolveExternalPlayer(frameUrl, referer, depth) {
  if (!frameUrl || depth > 2) return null;
  const inlineMedia = findMedia(frameUrl, frameUrl);
  if (inlineMedia) {
    registerHost(inlineMedia);
    return host.finishMedia({ url: inlineMedia, referer: frameUrl });
  }
  let res;
  try {
    res = fetchUrlDetail(frameUrl, referer);
  } catch (e) {
    return null;
  }
  const body = res.body;
  const finalUrl = res.finalUrl || frameUrl;
  if (!body) return null;

  // 兼容无 .m3u8 后缀的 HLS 直链
  if (/^\s*#EXTM3U/i.test(body)) {
    registerHost(finalUrl);
    return host.finishMedia({ url: finalUrl, referer: referer || finalUrl });
  }

  const info = parsePlayerInfo(body);
  if (info && info.url && isDirectMedia(info.url)) {
    const mediaUrl = absolute(info.url, finalUrl);
    registerHost(mediaUrl);
    return host.finishMedia({ url: mediaUrl, referer: finalUrl });
  }

  const direct = findMedia(body, finalUrl);
  if (direct) {
    registerHost(direct);
    return host.finishMedia({ url: direct, referer: finalUrl });
  }

  const iframes = extractIframes(body, finalUrl);
  for (const subUrl of iframes) {
    if (subUrl === frameUrl || subUrl === finalUrl) continue;
    const subRes = resolveExternalPlayer(subUrl, finalUrl, depth + 1);
    if (subRes) return subRes;
  }
  return null;
}

function resolveViaPlayerJs(from, rawUrl, pageUrl) {
  if (!from || !/^[a-zA-Z0-9_-]+$/.test(from)) return null;
  let js = "";
  try {
    js = fetchHtml("/static/player/" + from + ".js");
  } catch (e) {
    return null;
  }
  if (!js) return null;
  const m = /src=["']((?:https?:)?\/\/[^"'<>+\s]+?(?:url=|v=|id=))["']?\s*\+/i.exec(js)
    || /["']((?:https?:)?\/\/[^"'<>+\s]+?\?(?:[^"'<>+\s]*&)?url=)["']/i.exec(js);
  if (!m) return null;
  const parserUrl = absolute(m[1], pageUrl) + encodeURIComponent(rawUrl);
  return resolveExternalPlayer(parserUrl, pageUrl, 0);
}

function resolvePlayPath(playPath) {
  let html = "";
  try {
    html = fetchHtml(playPath);
  } catch (e) {
    return null;
  }
  const pageUrl = BASE + playPath;
  const hg = /"url":"(\d+)\|(\d+)"/.exec(html);
  if (hg) {
    registerHost("https://huangguoai.com/");
    const resp = host.fetch({
      method: "POST", url: "https://huangguoai.com/api/videos/" + hg[1] + "/episodes/" + hg[2] + "/playback",
      headers: { "User-Agent": UA, Accept: "application/json", "Content-Type": "application/json", "X-HG-Public-JSON": "1", Referer: "https://huangguoai.com/" },
      body: "{}", timeoutMs: 20000, anyStatus: true,
    });
    const rep = JSON.parse(resp.body);
    const u = rep.data && rep.data.streams && rep.data.streams.main;
    if (u) { registerHost(u); return host.finishMedia({ url: u, referer: "https://huangguoai.com/" }); }
  }

  // 1) 优先解析 MacCMS 的 player_aaaa / player_data
  const info = parsePlayerInfo(html);
  if (info && info.url) {
    if (isDirectMedia(info.url)) {
      const mediaUrl = absolute(info.url, pageUrl);
      registerHost(mediaUrl);
      return host.finishMedia({ url: mediaUrl, referer: pageUrl });
    }
    if (/^(?:https?:)?\/\//i.test(info.url)) {
      const extRes = resolveExternalPlayer(absolute(info.url, pageUrl), pageUrl, 0);
      if (extRes) return extRes;
    }
    if (info.from) {
      const jsRes = resolveViaPlayerJs(info.from, info.url, pageUrl);
      if (jsRes) return jsRes;
    }
  }

  // 2) 直接扫描播放页里的媒体直链
  const direct = findMedia(html, pageUrl);
  if (direct) {
    registerHost(direct);
    return host.finishMedia({ url: direct, referer: pageUrl });
  }

  // 3) 依次尝试播放页内的非广告 iframe（保留完整外部域名）
  const iframes = extractIframes(html, pageUrl);
  for (const frameUrl of iframes) {
    const frameRes = resolveExternalPlayer(frameUrl, pageUrl, 0);
    if (frameRes) return frameRes;
  }
  return null;
}

function resolveMedia(task) {
  let id = "";
  if (task && task.dramaId) id = String(task.dramaId).split(":").slice(1).join(":");
  id = id.trim();
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");

  const tried = {};
  const tryPath = function (p) {
    if (!p || tried[p]) return null;
    tried[p] = true;
    return resolvePlayPath(p);
  };

  // 1) 如果 chapterId 带了 sid-nid，优先解析对应线路
  const chap = String((task && (task.chapterId || (task.chapter && task.chapter.id))) || "");
  const cm = /(?:^|:)(\d+)-(\d+)$/.exec(chap);
  if (cm) {
    const res = tryPath("/index.php/vod/play/id/" + id + "/sid/" + cm[1] + "/nid/" + cm[2] + ".html");
    if (res) return res;
  }

  if (task && typeof task.index === "number" && task.index >= 0) {
    const res = tryPath("/index.php/vod/play/id/" + id + "/sid/1/nid/" + (task.index + 1) + ".html");
    if (res) return res;
  }

  // 2) 从详情页动态获取真实可用的 sid/nid 线路，逐一尝试
  try {
    const detailHtml = fetchHtml("/index.php/vod/detail/id/" + encodeURIComponent(id) + ".html");
    const playLinks = extractPlayPaths(detailHtml, id);
    for (const link of playLinks) {
      const res = tryPath(link.path);
      if (res) return res;
    }
  } catch (e) { /* 继续兜底 */ }

  // 3) 兜底尝试 sid/1/nid/1
  const fallback = tryPath("/index.php/vod/play/id/" + id + "/sid/1/nid/1.html");
  if (fallback) return fallback;

  throw new Error(sourceName + "未找到播放地址");
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
