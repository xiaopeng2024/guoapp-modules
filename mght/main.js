"use strict";
// mght (mght.cc) 站源: XOR 页面解密 + HTML 解析
const sourceName = "mght";
const BASES = ["https://mght.cc"];
const BASE_HOSTS = BASES.map(hostnameOf);
let BASE = BASES[0];
const DEFAULT_CRYPT_KEY = "Flux2024!@#";
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "11", name: "亚洲有码", path: "/label?id=11", pagePath: "/label?id=11&page={page}" },
  { id: "35", name: "91探花", path: "/label?id=35", pagePath: "/label?id=35&page={page}" },
  { id: "16", name: "成人动漫", path: "/label?id=16", pagePath: "/label?id=16&page={page}" },
  { id: "6", name: "日本精品", path: "/label?id=6", pagePath: "/label?id=6&page={page}" },
  { id: "15", name: "欧美精品", path: "/label?id=15", pagePath: "/label?id=15&page={page}" },
  { id: "14", name: "中文字幕", path: "/label?id=14", pagePath: "/label?id=14&page={page}" },
  { id: "7", name: "巨乳美乳", path: "/label?id=7", pagePath: "/label?id=7&page={page}" },
  { id: "4", name: "人妻熟女", path: "/label?id=4", pagePath: "/label?id=4&page={page}" },
  { id: "23", name: "国产色情", path: "/label?id=23", pagePath: "/label?id=23&page={page}" },
  { id: "40", name: "制服丝袜", path: "/label?id=40", pagePath: "/label?id=40&page={page}" },
  { id: "22", name: "网曝门", path: "/label?id=22", pagePath: "/label?id=22&page={page}" },
  { id: "18", name: "亚洲无码", path: "/label?id=18", pagePath: "/label?id=18&page={page}" },
  { id: "43", name: "精品推荐", path: "/label?id=43", pagePath: "/label?id=43&page={page}" },
  { id: "24", name: "主播直播", path: "/label?id=24", pagePath: "/label?id=24&page={page}" },
  { id: "5", name: "女优系列", path: "/label?id=5", pagePath: "/label?id=5&page={page}" },
  { id: "9", name: "口交颜射", path: "/label?id=9", pagePath: "/label?id=9&page={page}" },
  { id: "30", name: "Cosplay", path: "/label?id=30", pagePath: "/label?id=30&page={page}" },
  { id: "38", name: "自拍偷拍", path: "/label?id=38", pagePath: "/label?id=38&page={page}" },
  { id: "37", name: "网红流出", path: "/label?id=37", pagePath: "/label?id=37&page={page}" },
  { id: "36", name: "素人自拍", path: "/label?id=36", pagePath: "/label?id=36&page={page}" },
  { id: "8", name: "恋腿狂魔", path: "/label?id=8", pagePath: "/label?id=8&page={page}" },
  { id: "10", name: "欺辱凌辱", path: "/label?id=10", pagePath: "/label?id=10&page={page}" },
  { id: "12", name: "风情旗袍", path: "/label?id=12", pagePath: "/label?id=12&page={page}" },
  { id: "25", name: "剧情介绍", path: "/label?id=25", pagePath: "/label?id=25&page={page}" },
  { id: "3", name: "东南亚AV", path: "/label?id=3", pagePath: "/label?id=3&page={page}" },
  { id: "29", name: "多人多P", path: "/label?id=29", pagePath: "/label?id=29&page={page}" },
  { id: "41", name: "闷骚护士", path: "/label?id=41", pagePath: "/label?id=41&page={page}" },
  { id: "20", name: "伦理三级", path: "/label?id=20", pagePath: "/label?id=20&page={page}" },
  { id: "26", name: "唯美港姐", path: "/label?id=26", pagePath: "/label?id=26&page={page}" },
  { id: "21", name: "台湾精选", path: "/label?id=21", pagePath: "/label?id=21&page={page}" },
  { id: "34", name: "女同", path: "/label?id=34", pagePath: "/label?id=34&page={page}" },
  { id: "13", name: "韩国精品", path: "/label?id=13", pagePath: "/label?id=13&page={page}" },
  { id: "28", name: "野外暴露", path: "/label?id=28", pagePath: "/label?id=28&page={page}" },
  { id: "32", name: "瑜伽裤", path: "/label?id=32", pagePath: "/label?id=32&page={page}" },
  { id: "27", name: "古装戏", path: "/label?id=27", pagePath: "/label?id=27&page={page}" },
  { id: "33", name: "兽耳娘", path: "/label?id=33", pagePath: "/label?id=33&page={page}" },
  { id: "19", name: "传媒出品", path: "/label?id=19", pagePath: "/label?id=19&page={page}" },
];

function hostnameOf(url) {
  const m = /^https?:\/\/([^\/:?#]+)/i.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}

function originOf(url) {
  const m = /^(https?:\/\/[^\/?#]+)/i.exec(url || "");
  return m ? m[1] : "";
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

function base64ToBytes(str) {
  const s = String(str || "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!s) return [];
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
  return bytes;
}

function utf8BytesToString(bytes) {
  if (!bytes || !bytes.length) return "";
  if (typeof TextDecoder === "function") {
    try {
      return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
    } catch (e) { /* 回退纯 JS 解码 */ }
  }
  const chunks = [];
  let str = "";
  let i = 0;
  const len = bytes.length;
  while (i < len) {
    const b1 = bytes[i++];
    if (b1 < 0x80) {
      str += String.fromCharCode(b1);
    } else if ((b1 & 0xe0) === 0xc0 && i < len) {
      const b2 = bytes[i++];
      str += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
    } else if ((b1 & 0xf0) === 0xe0 && i + 1 < len) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      str += String.fromCharCode(((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
    } else if ((b1 & 0xf8) === 0xf0 && i + 2 < len) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const b4 = bytes[i++];
      let cp = ((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
      cp -= 0x10000;
      str += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    } else {
      str += String.fromCharCode(b1);
    }
    if (str.length >= 4096) {
      chunks.push(str);
      str = "";
    }
  }
  if (str) chunks.push(str);
  return chunks.join("");
}

function base64Decode(str) {
  return utf8BytesToString(base64ToBytes(str));
}

// 对应站点前端的 decrypt(s) / decryptPage(s) XOR 解密逻辑
function decryptFlux(b64, key) {
  const k = key || DEFAULT_CRYPT_KEY;
  const bytes = base64ToBytes(b64);
  if (!bytes.length) return "";
  const out = new Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    out[i] = bytes[i] ^ k.charCodeAt(i % k.length);
  }
  return utf8BytesToString(out);
}

function unwrapEncryptedPage(html) {
  const src = String(html || "");
  if (!src) return src;
  const keyMatch = /\bCRYPT_KEY\s*=\s*["']([^"']+)["']/i.exec(src);
  const key = keyMatch ? keyMatch[1] : DEFAULT_CRYPT_KEY;

  let decryptedTitle = "";
  const titleMatch = /document\.title\s*=\s*decrypt\(\s*["']([A-Za-z0-9+/=_-]+)["']\s*\)/i.exec(src);
  if (titleMatch) {
    decryptedTitle = decryptFlux(titleMatch[1], key).trim();
  }

  const pageMatch = /decryptPage\(\s*["']([A-Za-z0-9+/=_\s-]+)["']\s*\)/i.exec(src);
  if (!pageMatch) return src;

  let decodedHtml = decryptFlux(pageMatch[1], key);
  if (!decodedHtml) return src;

  if (decryptedTitle && !/<title>[^<]+<\/title>/i.test(decodedHtml)) {
    decodedHtml = "<title>" + decryptedTitle + "</title>\n" + decodedHtml;
  }
  return decodedHtml;
}

function fetchUrlDetail(url, referer) {
  registerHost(url);
  const response = host.fetchText({
    url: url,
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      Referer: referer || (BASE + "/"),
    },
    timeoutMs: 30000,
    followRedirects: true,
  });
  let rawBody = "";
  let finalUrl = url;
  if (typeof response === "string") {
    rawBody = response;
  } else if (response) {
    rawBody = response.body || "";
    finalUrl = response.finalUrl || response.url || url;
  }
  return {
    body: unwrapEncryptedPage(rawBody),
    rawBody: rawBody,
    finalUrl: finalUrl,
  };
}

function fetchHtmlDetail(path) {
  let lastError = null;
  const ordered = [BASE].concat(BASES.filter((b) => b !== BASE));
  for (let i = 0; i < ordered.length; i++) {
    const base = ordered[i];
    try {
      const targetUrl = /^https?:\/\//i.test(path) ? path : (base + path);
      const res = fetchUrlDetail(targetUrl, base + "/");
      const finalOrigin = originOf(res.finalUrl);
      if (finalOrigin) {
        registerHost(finalOrigin);
        BASE = finalOrigin;
      } else {
        BASE = base;
      }
      return res;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error(sourceName + "请求失败");
}

function fetchHtml(path) {
  return fetchHtmlDetail(path).body || "";
}

function decode(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    })
    .replace(/&#(\d+);/g, function (_, dec) {
      return String.fromCharCode(parseInt(dec, 10));
    })
    .replace(/&nbsp;/g, " ");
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

function stripTags(html) {
  return decode(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function normalizeUrlScheme(u) {
  return String(u || "").replace(/^https?:/i, function (m) {
    return m.toLowerCase();
  });
}

function absolute(ref, baseUrl) {
  if (!ref) return "";
  ref = normalizeUrlScheme(decode(ref).trim().replace(/^['"]|['"]$/g, ""));
  if (!ref || /^(?:javascript:|data:|about:|#)/i.test(ref)) return "";
  if (ref.indexOf("//") === 0) return "https:" + ref;
  if (/^https?:\/\//i.test(ref)) return ref;
  const originBase = baseUrl || (BASE + "/");
  try {
    return host.resolveUrl(originBase, ref);
  } catch (e) {
    const origin = /^https?:\/\/[^/]+/i.exec(originBase);
    if (ref.indexOf("/") === 0 && origin) return origin[0] + ref;
    return originBase.replace(/\/[^/]*$/, "/") + ref;
  }
}

function extractCoverFromTag(snippet, baseUrl) {
  const img = /<img\b[^>]*>/i.exec(snippet || "");
  if (img) {
    const tag = img[0];
    const attrs = ["data-original", "data-src", "data-lazy-src", "src"];
    for (let i = 0; i < attrs.length; i++) {
      const m = new RegExp("(?:^|\\s)" + attrs[i] + "\\s*=\\s*[\"']([^\"']+)[\"']", "i").exec(tag);
      if (m && m[1] && !/^data:image/i.test(m[1])) {
        return absolute(m[1], baseUrl);
      }
    }
  }
  const bg = /background(?:-image)?\s*:\s*url\(\s*["']?([^"')]+)["']?\s*\)/i.exec(snippet || "");
  if (bg && bg[1]) return absolute(bg[1], baseUrl);
  return "";
}

function parseCards(html, categoryName, baseUrl) {
  const items = [];
  const seen = {};
  const src = String(html || "");

  // 匹配解密后真实的视频卡片: <a href="/player?id=208360" class="video-card">...</a>
  const cardRe = /<a\b[^>]*\bhref\s*=\s*["'][^"']*\/player\?(?:[^"']*&)?id=(\d+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = cardRe.exec(src)) !== null) {
    const id = m[1];
    const inner = m[2] || "";
    const cover = extractCoverFromTag(inner, baseUrl);
    let title = "";

    const alt = /\balt\s*=\s*["']([^"']+)["']/i.exec(inner);
    if (alt) title = decode(alt[1]).trim();
    if (!title) {
      const tEl = /<(?:h[1-6]|div|p|span)[^>]*class=["'][^"']*(?:title|name|tit)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h[1-6]|div|p|span)>/i.exec(inner);
      if (tEl) title = stripTags(tEl[1]);
    }
    if (!title) {
      const ta = /\btitle\s*=\s*["']([^"']+)["']/i.exec(m[0]);
      if (ta) title = decode(ta[1]).trim();
    }

    if (seen[id]) {
      if (!seen[id].cover && cover) {
        registerHost(cover);
        seen[id].cover = cover;
        seen[id].coverUrl = cover;
      }
      if ((seen[id].title === id || !seen[id].title) && title) {
        seen[id].title = title;
        seen[id].name = title;
      }
      continue;
    }

    if (!cover && !title) continue;
    if (cover) registerHost(cover);
    const finalTitle = title || id;
    const drama = {
      id: host.dramaId(id),
      source: host.source,
      sourceId: id,
      title: finalTitle,
      name: finalTitle,
      channelName: sourceName,
      categoryName: categoryName || "",
      cover: cover || "",
      coverUrl: cover || "",
      totalEpisode: 1,
      episodeCount: 1,
    };
    seen[id] = drama;
    items.push(drama);
  }
  return items;
}

function categories() { return CATEGORIES; }

function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}

function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  if (page > 1 && !entry.pagePath) return { items: [], hasMore: false };
  const path = page > 1 ? entry.pagePath.replace("{page}", page) : entry.path;
  const res = fetchHtmlDetail(path);
  let html = res.body || "";
  if (entry.section) {
    const start = html.indexOf(entry.section);
    if (start >= 0) html = html.slice(start, start + 80000);
  }
  const items = parseCards(html, entry.name, res.finalUrl);
  const nextPageRe = new RegExp("[?&]page=" + (page + 1) + "(?:[\"'&\\s]|$)|下一页", "i");
  return {
    items: entry.section ? items.slice(0, 24) : items,
    hasMore: !!entry.pagePath && (nextPageRe.test(html) || items.length >= 10),
  };
}

function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const enc = encodeURIComponent(q);
  const p = page > 1 ? "&page=" + page : "";
  const candidates = [
    "/search?q=" + enc + p,
    "/search?keyword=" + enc + p,
    "/search?wd=" + enc + p,
    "/search?key=" + enc + p,
  ];
  for (let i = 0; i < candidates.length; i++) {
    try {
      const res = fetchHtmlDetail(candidates[i]);
      const items = parseCards(res.body, "", res.finalUrl);
      if (items.length) {
        const nextPageRe = new RegExp("[?&]page=" + (page + 1) + "(?:[\"'&\\s]|$)|下一页", "i");
        return { items, hasMore: nextPageRe.test(res.body || "") || items.length >= 10 };
      }
    } catch (e) { /* 尝试下一种搜索路由 */ }
  }
  return { items: [], hasMore: false };
}

function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const res = fetchHtmlDetail("/player?id=" + encodeURIComponent(id));
  const html = res.body || "";
  const pageUrl = res.finalUrl || (BASE + "/player?id=" + encodeURIComponent(id));

  let title = id;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)
    || /<title>([^<]+)<\/title>/i.exec(html);
  if (h1) {
    title = stripTags(h1[1]).replace(/\s*[-_|]\s*mght.*$/i, "").trim() || id;
  }

  let cover = "";
  const poster = /\b(?:poster|data-poster)\s*=\s*["']([^"']+)["']/i.exec(html)
    || /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (poster) cover = absolute(poster[1], pageUrl);
  if (!cover) cover = extractCoverFromTag(html, pageUrl);
  if (cover) registerHost(cover);

  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html)
    || /name=["']description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();

  const chapters = [{
    id: host.chapterId(id, "1-1"),
    source: host.source,
    title: "HD",
    currentEpisode: 1,
  }];

  const drama = {
    id: host.dramaId(id),
    source: host.source,
    sourceId: id,
    title,
    name: title,
    channelName: sourceName,
    categoryName: "",
    cover,
    coverUrl: cover,
    desc,
    intro: desc,
    description: desc,
    totalEpisode: chapters.length,
    episodeCount: chapters.length,
  };
  return { drama, chapters };
}

function isBadMediaUrl(u) {
  return /vod\.jpg|preview|trailer|poster|thumb|\.(?:jpg|jpeg|png|gif|webp|css|js)(?:\?|$)/i.test(u || "");
}

function extractDataVideoUrl(html, baseUrl, key) {
  // 精准匹配播放器按钮上的 data-video-url="https://myavimg.top/VodPlay/videoUrl/play_xxx.m3u8"
  const re = /\b(?:data-video-url|data-play-url|data-m3u8|data-stream-url)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html || "")) !== null) {
    let val = decode(m[1]).trim();
    if (!val) continue;
    if (!/^(?:https?:)?\/\//i.test(val) && val.indexOf("/") !== 0 && /^[A-Za-z0-9+/=_-]{16,}$/.test(val)) {
      const dec = decryptFlux(val, key);
      if (/^https?:\/\//i.test(dec)) val = dec;
    }
    const u = absolute(val, baseUrl);
    if (u && /^https?:\/\//i.test(u) && !isBadMediaUrl(u)) return u;
  }
  return "";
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
  for (let i = 0; i < patterns.length; i++) {
    let m;
    while ((m = patterns[i].exec(text)) !== null) {
      const candidate = absolute(m[0], baseUrl);
      if (isBadMediaUrl(candidate)) continue;
      return candidate;
    }
  }

  const encPatterns = [
    /https?%3A%2F%2F[^\s"'<>\\&]+?\.m3u8(?:%3F[^\s"'<>\\&]*)?/gi,
    /https?%3A%2F%2F[^\s"'<>\\&]+?\.mp4(?:%3F[^\s"'<>\\&]*)?/gi,
  ];
  for (let i = 0; i < encPatterns.length; i++) {
    let m;
    while ((m = encPatterns[i].exec(text)) !== null) {
      const candidate = normalizeUrlScheme(decodeEscaped(m[0]));
      if (/^https?:\/\//i.test(candidate) && !isBadMediaUrl(candidate)) return candidate;
    }
  }

  const videoTag = /<(?:video|source)\b[^>]*\b(?:src|data-src)\s*=\s*["']([^"']+)["']/gi;
  let vm;
  while ((vm = videoTag.exec(text)) !== null) {
    const candidate = absolute(vm[1], baseUrl);
    if (/^https?:\/\//i.test(candidate) && !isBadMediaUrl(candidate)) return candidate;
  }

  return "";
}

function extractIframes(html, baseUrl) {
  const urls = [];
  const seen = {};
  const re = /<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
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

  if (/^\s*#EXTM3U/i.test(body)) {
    registerHost(finalUrl);
    return host.finishMedia({ url: finalUrl, referer: referer || finalUrl });
  }

  const direct = extractDataVideoUrl(body, finalUrl) || findMedia(body, finalUrl);
  if (direct) {
    registerHost(direct);
    return host.finishMedia({ url: direct, referer: finalUrl });
  }

  const iframes = extractIframes(body, finalUrl);
  for (let i = 0; i < iframes.length; i++) {
    const subUrl = iframes[i];
    if (subUrl === frameUrl || subUrl === finalUrl) continue;
    const subRes = resolveExternalPlayer(subUrl, finalUrl, depth + 1);
    if (subRes) return subRes;
  }
  return null;
}

function resolveMedia(task) {
  let id = "";
  if (task && task.sourceId) {
    id = String(task.sourceId).trim();
  } else if (task && task.dramaId) {
    id = String(task.dramaId).split(":").slice(1).join(":").trim();
  }
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");

  const res = fetchHtmlDetail("/player?id=" + encodeURIComponent(id));
  const html = res.body || "";
  const pageUrl = res.finalUrl || (BASE + "/player?id=" + encodeURIComponent(id));
  const keyMatch = /\bCRYPT_KEY\s*=\s*["']([^"']+)["']/i.exec(res.rawBody || "");
  const key = keyMatch ? keyMatch[1] : DEFAULT_CRYPT_KEY;

  // 1) 优先提取播放按钮上的 data-video-url 直链
  const dataUrl = extractDataVideoUrl(html, pageUrl, key);
  if (dataUrl) {
    registerHost(dataUrl);
    return host.finishMedia({ url: dataUrl, referer: pageUrl });
  }

  // 2) 扫描解密后页面中的 m3u8 / mp4 直链
  const direct = findMedia(html, pageUrl);
  if (direct) {
    registerHost(direct);
    return host.finishMedia({ url: direct, referer: pageUrl });
  }

  // 3) 兜底解析非广告 iframe
  const iframes = extractIframes(html, pageUrl);
  for (let i = 0; i < iframes.length; i++) {
    const frameRes = resolveExternalPlayer(iframes[i], pageUrl, 0);
    if (frameRes) return frameRes;
  }

  throw new Error(sourceName + "未找到播放地址");
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
