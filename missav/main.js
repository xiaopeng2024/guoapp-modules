"use strict";
// 预编译常用正则（必须放在顶层执行逻辑之前，避免 TDZ 引用错误）
const RE_HOST = /^https?:\/\/([^\/:?#]+)/i;
const RE_ABS_HTTP = /^https?:\/\//i;
const RE_ORIGIN = /^https?:\/\/[^/]+/i;
const RE_SLUG = /^(?:https?:\/\/[^/?#]+)?\/(?:dm\d+\/)?(?:cn|zh|en|ja)\/([a-z0-9][a-z0-9_-]*)\/?(?:\?.*)?$/i;
const RE_BAD_IMG = /(?:logo|favicon|icon|avatar|flag|sprite|\.svg(?:\?|$))/i;
const RE_TIME_TITLE = /^\d{1,2}:\d{2}(?::\d{2})?$/;
const RE_BAD_TITLE = /^(?:中文字幕|无码|無碼|高清|HD|VR|4K)$/i;
const RE_ATTR_HREF = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const RE_ATTR_DATA_SRC = /\bdata-src\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const RE_ATTR_DATA_ORIG = /\bdata-original\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const RE_ATTR_SRC = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const RE_ATTR_ALT = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const RE_ATTR_TITLE = /\btitle\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const RE_IMG_TAG = /<img\b[^>]*>/i;
const RE_DM_REDIRECT = /^https?:\/\/[^/]+(\/dm\d+)(\/[^?#]*)/i;
const RE_H1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i;
const RE_OG_TITLE = /property=["']og:title["'][^>]+content=["']([^"']+)["']/i;
const RE_TITLE_TAG = /<title>([^<]+)<\/title>/i;
const RE_OG_IMG_1 = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i;
const RE_OG_IMG_2 = /content=["']([^"']+)["'][^>]+property=["']og:image["']/i;
const RE_OG_DESC_1 = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i;
const RE_OG_DESC_2 = /content=["']([^"']*)["'][^>]+property=["']og:description["']/i;
const RE_BAD_MEDIA = /vod\.jpg|preview|trailer|poster|thumb|\.(?:jpg|jpeg|png|gif|webp|css|js)(?:\?|$)/i;
const RE_RETURN_P = /return\s+p\s*;?\s*\}/;

// MissAV (missav.live) 站源：极速解析 + 分页修复 + 缓存复用 + Packer 解包提取 HLS
const sourceName = "MissAV";
const BASES = ["https://missav.live"];
const BASE_HOSTS = BASES.map(hostnameOf);
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 真实影片列表分类（统一使用 {page} 占位符，保持原始字段结构）
const CATEGORIES = [
  { id: "c0", name: "推荐给你", path: "/cn", pagePath: "/cn/new?page={page}" },
  { id: "c1", name: "中出", path: "/cn/genres/%E4%B8%AD%E5%87%BA", pagePath: "/cn/genres/%E4%B8%AD%E5%87%BA?page={page}" },
  { id: "c2", name: "巨乳", path: "/cn/genres/%E5%B7%A8%E4%B9%B3", pagePath: "/cn/genres/%E5%B7%A8%E4%B9%B3?page={page}" },
  { id: "c3", name: "口交", path: "/cn/genres/%E5%8F%A3%E4%BA%A4", pagePath: "/cn/genres/%E5%8F%A3%E4%BA%A4?page={page}" },
  { id: "c4", name: "新作上市", path: "/cn/release", pagePath: "/cn/release?page={page}" },
  { id: "c5", name: "最近更新", path: "/cn/new", pagePath: "/cn/new?page={page}" },
  { id: "c6", name: "无码影片", path: "/cn/fc2", pagePath: "/cn/fc2?page={page}" },
  { id: "c7", name: "随机", path: "/cn/new", pagePath: "/cn/new?page={page}" },
  { id: "c8", name: "中文字幕", path: "/cn/chinese-subtitle", pagePath: "/cn/chinese-subtitle?page={page}" },
  { id: "c9", name: "无码流出", path: "/cn/uncensored-leak", pagePath: "/cn/uncensored-leak?page={page}" },
  { id: "c10", name: "今日热门", path: "/cn/today-hot", pagePath: "/cn/today-hot?page={page}" },
  { id: "c11", name: "本周热门", path: "/cn/weekly-hot", pagePath: "/cn/weekly-hot?page={page}" },
  { id: "c12", name: "本月热门", path: "/cn/monthly-hot", pagePath: "/cn/monthly-hot?page={page}" },
  { id: "c13", name: "SIRO", path: "/cn/siro", pagePath: "/cn/siro?page={page}" },
  { id: "c14", name: "LUXU", path: "/cn/luxu", pagePath: "/cn/luxu?page={page}" },
  { id: "c15", name: "GANA", path: "/cn/gana", pagePath: "/cn/gana?page={page}" },
  { id: "c16", name: "PRESTIGE PREMIUM", path: "/cn/maan", pagePath: "/cn/maan?page={page}" },
  { id: "c17", name: "S-CUTE", path: "/cn/scute", pagePath: "/cn/scute?page={page}" },
  { id: "c18", name: "ARA", path: "/cn/ara", pagePath: "/cn/ara?page={page}" },
  { id: "c19", name: "FC2", path: "/cn/fc2", pagePath: "/cn/fc2?page={page}" },
  { id: "c20", name: "HEYZO", path: "/cn/heyzo", pagePath: "/cn/heyzo?page={page}" },
  { id: "c21", name: "东京热", path: "/cn/tokyohot", pagePath: "/cn/tokyohot?page={page}" },
  { id: "c22", name: "一本道", path: "/cn/1pondo", pagePath: "/cn/1pondo?page={page}" },
  { id: "c23", name: "Caribbeancom", path: "/cn/caribbeancom", pagePath: "/cn/caribbeancom?page={page}" },
  { id: "c24", name: "Caribbeancompr", path: "/cn/caribbeancompr", pagePath: "/cn/caribbeancompr?page={page}" },
  { id: "c25", name: "10musume", path: "/cn/10musume", pagePath: "/cn/10musume?page={page}" },
  { id: "c26", name: "pacopacomama", path: "/cn/pacopacomama", pagePath: "/cn/pacopacomama?page={page}" },
  { id: "c27", name: "Gachinco", path: "/cn/gachinco", pagePath: "/cn/gachinco?page={page}" },
  { id: "c28", name: "XXX-AV", path: "/cn/xxxav", pagePath: "/cn/xxxav?page={page}" },
  { id: "c29", name: "人妻斩", path: "/cn/marriedslash", pagePath: "/cn/marriedslash?page={page}" },
  { id: "c30", name: "顽皮4610", path: "/cn/naughty4610", pagePath: "/cn/naughty4610?page={page}" },
  { id: "c31", name: "顽皮0930", path: "/cn/naughty0930", pagePath: "/cn/naughty0930?page={page}" },
  { id: "c32", name: "麻豆传媒", path: "/cn/madou", pagePath: "/cn/madou?page={page}" },
  { id: "c33", name: "TWAV", path: "/cn/twav", pagePath: "/cn/twav?page={page}" },
  { id: "c34", name: "Furuke", path: "/cn/furuke", pagePath: "/cn/furuke?page={page}" },
  { id: "c35", name: "韩国直播", path: "/cn/klive", pagePath: "/cn/klive?page={page}" },
  { id: "c36", name: "中国直播", path: "/cn/clive", pagePath: "/cn/clive?page={page}" }
];

// 非影片路径黑名单
const NON_VIDEO_SLUGS = {
  new: 1, release: 1, "chinese-subtitle": 1, "english-subtitle": 1, "uncensored-leak": 1,
  "today-hot": 1, "weekly-hot": 1, "monthly-hot": 1, vr: 1, fc2: 1,
  siro: 1, luxu: 1, gana: 1, maan: 1, scute: 1, ara: 1,
  heyzo: 1, tokyohot: 1, "1pondo": 1, caribbeancom: 1, caribbeancompr: 1,
  "10musume": 1, pacopacomama: 1, gachinco: 1, xxxav: 1, marriedslash: 1,
  naughty4610: 1, naughty0930: 1, madou: 1, twav: 1, furuke: 1, klive: 1, clive: 1,
  genres: 1, makers: 1, actresses: 1, search: 1, series: 1, labels: 1, tags: 1,
  studios: 1, directors: 1, saved: 1, playlists: 1, history: 1, vip: 1,
  login: 1, register: 1, logout: 1, dmca: 1, site: 1, contact: 1, privacy: 1,
  terms: 1, faq: 1, amateur: 1, uncensored: 1, "my-collection": 1, ranking: 1
};

// 轻量内存缓存：减少重复请求与重定向耗时
const CATALOG_CACHE = {};
const CATALOG_CACHE_KEYS = [];
const DETAIL_CACHE = {};
const DETAIL_CACHE_KEYS = [];
const CATEGORY_REDIRECT_PATH = {};
const CATEGORY_PAGE1_SIG = {};

function cacheGet(store, key, ttlMs) {
  const entry = store[key];
  if (!entry) return null;
  if (Date.now() - entry.ts > ttlMs) {
    delete store[key];
    return null;
  }
  return entry.val;
}

function cacheSet(store, keys, maxLen, key, val) {
  if (!Object.prototype.hasOwnProperty.call(store, key)) {
    keys.push(key);
    while (keys.length > maxLen) {
      delete store[keys.shift()];
    }
  }
  store[key] = { val, ts: Date.now() };
}

function hostnameOf(url) {
  const m = RE_HOST.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}

function registerHost(url) {
  const h = hostnameOf(url);
  if (!h || BASE_HOSTS.indexOf(h) >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* ignore */ }
}

function fetchHtmlDetail(path) {
  let lastError = null;
  const ordered = BASES.length === 1 ? BASES : [BASE].concat(BASES.filter((b) => b !== BASE));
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
        timeoutMs: 12000,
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
      Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9",
      Referer: referer || (BASE + "/"),
    },
    timeoutMs: 12000,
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
    const origin = RE_ORIGIN.exec(originBase);
    if (origin) return origin[0] + ref;
  }
  try {
    return host.resolveUrl(originBase, ref);
  } catch (e) {
    return originBase.replace(/\/[^/]*$/, "/") + ref;
  }
}

function matchAttr(re, tag) {
  const m = re.exec(tag || "");
  return m ? decode(m[1] !== undefined ? m[1] : m[2]).trim() : "";
}

function extractImgCover(imgTag, baseUrl) {
  if (!imgTag) return "";
  const c1 = matchAttr(RE_ATTR_DATA_SRC, imgTag);
  if (c1 && c1.indexOf("data:") !== 0 && !RE_BAD_IMG.test(c1)) return absolute(c1, baseUrl);
  const c2 = matchAttr(RE_ATTR_DATA_ORIG, imgTag);
  if (c2 && c2.indexOf("data:") !== 0 && !RE_BAD_IMG.test(c2)) return absolute(c2, baseUrl);
  const c3 = matchAttr(RE_ATTR_SRC, imgTag);
  if (c3 && c3.indexOf("data:") !== 0 && !RE_BAD_IMG.test(c3)) return absolute(c3, baseUrl);
  return "";
}

function extractVideoSlug(href) {
  if (!href) return "";
  const m = RE_SLUG.exec(decode(href).trim());
  if (!m) return "";
  const slug = m[1].toLowerCase();
  if (slug.length < 3 || NON_VIDEO_SLUGS[slug]) return "";
  return slug;
}

function isUsefulTitle(text) {
  if (!text || text.length < 2) return false;
  if (RE_TIME_TITLE.test(text) || RE_BAD_TITLE.test(text)) return false;
  return true;
}

// 使用 indexOf 快速剔除无关大块标签，避免 [\s\S]*? 正则回溯卡顿
function removeTagBlock(html, tagName) {
  const lower = html.toLowerCase();
  const openTag = "<" + tagName;
  const closeTag = "</" + tagName + ">";
  const openLen = openTag.length;
  const closeLen = closeTag.length;
  let out = "";
  let pos = 0;
  while (pos < html.length) {
    const start = lower.indexOf(openTag, pos);
    if (start < 0) {
      out += html.slice(pos);
      break;
    }
    const nextCh = lower.charCodeAt(start + openLen);
    // 仅当标签名后紧跟空白、'>' 或 '/' 时才视为目标标签，避免误删 <nav-item> 等
    if (nextCh > 32 && nextCh !== 62 && nextCh !== 47) {
      out += html.slice(pos, start + openLen);
      pos = start + openLen;
      continue;
    }
    out += html.slice(pos, start);
    const end = lower.indexOf(closeTag, start + openLen);
    if (end < 0) break;
    pos = end + closeLen;
  }
  return out;
}

function cleanBodyHtml(html) {
  let s = String(html || "");
  const bodyIdx = s.toLowerCase().indexOf("<body");
  if (bodyIdx > 0) s = s.slice(bodyIdx);
  s = removeTagBlock(s, "script");
  s = removeTagBlock(s, "style");
  s = removeTagBlock(s, "nav");
  s = removeTagBlock(s, "footer");
  return s;
}

function parseCards(html, categoryName, baseUrl) {
  const items = [];
  const seen = {};
  const body = cleanBodyHtml(html);

  const aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = aRe.exec(body)) !== null) {
    const attrs = m[1];
    if (attrs.indexOf("href") < 0 && attrs.indexOf("HREF") < 0) continue;
    const href = matchAttr(RE_ATTR_HREF, attrs);
    const slug = extractVideoSlug(href);
    if (!slug) continue;

    const inner = m[2];
    const imgMatch = inner.indexOf("<img") >= 0 || inner.indexOf("<IMG") >= 0 ? RE_IMG_TAG.exec(inner) : null;
    if (imgMatch) {
      const cover = extractImgCover(imgMatch[0], baseUrl);
      if (!cover) continue;
      let title = matchAttr(RE_ATTR_ALT, imgMatch[0]) || matchAttr(RE_ATTR_ALT, attrs) || matchAttr(RE_ATTR_TITLE, attrs);
      title = title.replace(/\s+/g, " ").trim();
      if (!seen[slug]) {
        const finalTitle = title || slug.toUpperCase();
        const drama = {
          id: host.dramaId(slug),
          source: host.source,
          sourceId: slug,
          title: finalTitle,
          name: finalTitle,
          channelName: sourceName,
          categoryName: categoryName || "",
          cover,
          coverUrl: cover,
          totalEpisode: 1,
          episodeCount: 1,
        };
        seen[slug] = drama;
        items.push(drama);
      } else if (!seen[slug].cover && cover) {
        seen[slug].cover = cover;
        seen[slug].coverUrl = cover;
      }
    } else if (seen[slug]) {
      const textTitle = stripTags(inner);
      if (isUsefulTitle(textTitle) && (seen[slug].title === slug.toUpperCase() || textTitle.length > seen[slug].title.length)) {
        seen[slug].title = textTitle;
        seen[slug].name = textTitle;
      }
    }
  }

  // 兜底：若改版后 <img> 不在 <a> 内部，按 thumbnail 卡片块解析
  if (!items.length) {
    const blocks = body.split(/<div\b[^>]*class=["'][^"']*thumbnail[^"']*["'][^>]*>/i);
    for (let i = 1; i < blocks.length; i++) {
      const chunk = blocks[i].slice(0, 2200);
      const href = matchAttr(RE_ATTR_HREF, chunk);
      const slug = extractVideoSlug(href);
      if (!slug || seen[slug]) continue;
      const imgM = RE_IMG_TAG.exec(chunk);
      const cover = imgM ? extractImgCover(imgM[0], baseUrl) : "";
      if (!cover) continue;
      const title = ((imgM ? matchAttr(RE_ATTR_ALT, imgM[0]) : "") || slug.toUpperCase()).replace(/\s+/g, " ").trim();
      const drama = {
        id: host.dramaId(slug),
        source: host.source,
        sourceId: slug,
        title,
        name: title,
        channelName: sourceName,
        categoryName: categoryName || "",
        cover,
        coverUrl: cover,
        totalEpisode: 1,
        episodeCount: 1,
      };
      seen[slug] = drama;
      items.push(drama);
    }
  }

  return items;
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function resolveCategory(category) {
  if (!category) return CATEGORIES[0];
  const key = typeof category === "object"
    ? String(category.id || category.name || category.path || "").trim()
    : String(category).trim();
  if (!key) return CATEGORIES[0];
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    if (c.id === key || c.name === key || c.path === key) return c;
  }
  return CATEGORIES[0];
}

function categories() {
  return CATEGORIES;
}

function validCategory(category) {
  if (category === "" || category === null || category === undefined) return true;
  const key = typeof category === "object"
    ? String(category.id || category.name || category.path || "").trim()
    : String(category).trim();
  if (!key) return true;
  return CATEGORIES.some((c) => c.id === key || c.name === key || c.path === key);
}

function buildPagePath(entry, pageNum) {
  if (pageNum <= 1) return entry.path;
  // 优先复用已缓存的 /dmXX 跳转前缀，省去翻页时的 302 跳转延迟
  const cachedBase = CATEGORY_REDIRECT_PATH[entry.id];
  if (cachedBase && entry.id !== "c0") {
    return cachedBase + (cachedBase.indexOf("?") >= 0 ? "&" : "?") + "page=" + pageNum;
  }
  return entry.pagePath.replace(/\{\{?page\}\}?/g, String(pageNum));
}

function recordRedirectPrefix(entry, finalUrl) {
  if (!finalUrl || entry.id === "c0") return;
  const m = RE_DM_REDIRECT.exec(finalUrl);
  if (m && m[2]) {
    CATEGORY_REDIRECT_PATH[entry.id] = m[1] + m[2];
  }
}

function itemsSignature(items) {
  if (!items || !items.length) return "";
  return items.map((x) => x.sourceId).join(",");
}

function catalogPage(page, category) {
  const p = Number(page) > 0 ? Number(page) : 1;
  const entry = resolveCategory(category);
  if (p > 1 && !entry.pagePath) return { items: [], hasMore: false };

  // c7（随机）：每次随机抽取第 1~60 页并打乱顺序，避免重复
  if (entry.id === "c7") {
    const randPage = Math.floor(Math.random() * 60) + 1;
    const reqPath = entry.pagePath.replace(/\{\{?page\}\}?/g, String(randPage));
    const res = fetchHtmlDetail(reqPath);
    const items = shuffleInPlace(parseCards(res.body, entry.name, res.finalUrl));
    return { items, hasMore: items.length > 0 };
  }

  const cacheKey = entry.id + ":" + p;
  const cached = cacheGet(CATALOG_CACHE, cacheKey, 30000);
  if (cached) {
    return { items: cached.items.slice(), hasMore: cached.hasMore };
  }

  let path = buildPagePath(entry, p);
  let res = fetchHtmlDetail(path);
  let items = parseCards(res.body, entry.name, res.finalUrl);

  // 如果缓存的跳转路径失效，自动回退原始分页路径重试一次
  if (!items.length && p > 1 && CATEGORY_REDIRECT_PATH[entry.id]) {
    delete CATEGORY_REDIRECT_PATH[entry.id];
    path = entry.pagePath.replace(/\{\{?page\}\}?/g, String(p));
    res = fetchHtmlDetail(path);
    items = parseCards(res.body, entry.name, res.finalUrl);
  }

  if (p === 1) {
    recordRedirectPrefix(entry, res.finalUrl);
    CATEGORY_PAGE1_SIG[entry.id] = itemsSignature(items);
  } else if (items.length && CATEGORY_PAGE1_SIG[entry.id] && itemsSignature(items) === CATEGORY_PAGE1_SIG[entry.id]) {
    // 站方超出最大页码回退到了第 1 页，主动终止分页避免重复刷屏
    return { items: [], hasMore: false };
  }

  const hasNextCue = res.body.indexOf("page=" + (p + 1)) >= 0 || res.body.indexOf('rel="next"') >= 0;
  const result = {
    items,
    hasMore: !!entry.pagePath && items.length > 0 && (hasNextCue || items.length >= 8),
  };
  if (items.length > 0) {
    cacheSet(CATALOG_CACHE, CATALOG_CACHE_KEYS, 16, cacheKey, result);
  }
  return { items: result.items.slice(), hasMore: result.hasMore };
}

function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const p = Number(page) > 0 ? Number(page) : 1;
  const cacheKey = "q:" + q + ":" + p;
  const cached = cacheGet(CATALOG_CACHE, cacheKey, 30000);
  if (cached) {
    return { items: cached.items.slice(), hasMore: cached.hasMore };
  }

  const encoded = encodeURIComponent(q);
  const path = p > 1 ? ("/cn/search/" + encoded + "?page=" + p) : ("/cn/search/" + encoded);
  const res = fetchHtmlDetail(path);
  const items = parseCards(res.body, "", res.finalUrl);
  const hasNextCue = res.body.indexOf("page=" + (p + 1)) >= 0 || res.body.indexOf('rel="next"') >= 0;
  const result = { items, hasMore: items.length > 0 && (hasNextCue || items.length >= 8) };
  if (items.length > 0) {
    cacheSet(CATALOG_CACHE, CATALOG_CACHE_KEYS, 16, cacheKey, result);
  }
  return { items: result.items.slice(), hasMore: result.hasMore };
}

function fetchVideoPage(id, forceFresh) {
  if (!forceFresh) {
    const cached = cacheGet(DETAIL_CACHE, id, 180000);
    if (cached && cached.body) return cached;
  }
  const res = fetchHtmlDetail("/cn/" + encodeURIComponent(id));
  if (res && res.body && res.body.length > 1000) {
    cacheSet(DETAIL_CACHE, DETAIL_CACHE_KEYS, 12, id, res);
  }
  return res;
}

function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const res = fetchVideoPage(id, false);
  const html = res.body;

  let title = id.toUpperCase();
  const h1 = RE_H1.exec(html) || RE_OG_TITLE.exec(html) || RE_TITLE_TAG.exec(html);
  if (h1) {
    title = stripTags(h1[1]).replace(/\s*[-|]\s*MissAV.*$/i, "").trim() || title;
  }

  let cover = "";
  const og = RE_OG_IMG_1.exec(html) || RE_OG_IMG_2.exec(html);
  if (og) cover = absolute(og[1], res.finalUrl);
  if (!cover) cover = "https://fourhoi.com/" + id + "/cover-n.jpg";

  let desc = "";
  const ogd = RE_OG_DESC_1.exec(html) || RE_OG_DESC_2.exec(html);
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
    totalEpisode: 1,
    episodeCount: 1,
  };
  return { drama, chapters };
}

// ---------- 纯 JS 安全解包 Dean Edwards Packer ----------

function readJsString(str, startIdx) {
  let i = startIdx;
  while (i < str.length && str.charCodeAt(i) <= 32) i++;
  const quote = str[i];
  if (quote !== "'" && quote !== '"') return null;
  i++;
  let out = "";
  while (i < str.length) {
    const ch = str[i];
    if (ch === "\\") {
      if (i + 1 >= str.length) break;
      const next = str[i + 1];
      if (next === "n") out += "\n";
      else if (next === "r") out += "\r";
      else if (next === "t") out += "\t";
      else out += next;
      i += 2;
      continue;
    }
    if (ch === quote) return { value: out, nextIdx: i + 1 };
    out += ch;
    i++;
  }
  return null;
}

function encodeBase(num, radix) {
  const base = radix > 1 ? radix : 36;
  return (num < base ? "" : encodeBase(Math.floor(num / base), base)) +
    ((num = num % base) > 35 ? String.fromCharCode(num + 29) : num.toString(36));
}

function unpackAllPackers(html) {
  const unpackedList = [];
  if (!html || html.indexOf("eval(") < 0) return unpackedList;
  const headRe = /eval\s*\(\s*function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k\s*,\s*e\s*,\s*[dr]\s*\)/gi;
  let m;
  while ((m = headRe.exec(html)) !== null) {
    const slice = html.slice(m.index, m.index + 640);
    const retM = RE_RETURN_P.exec(slice);
    if (!retM) continue;
    const afterRet = m.index + retM.index + retM[0].length;
    let pos = html.indexOf("(", afterRet);
    if (pos < 0 || pos - afterRet > 30) continue;
    pos++;

    const pRes = readJsString(html, pos);
    if (!pRes) continue;
    pos = pRes.nextIdx;

    const acMatch = /^\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*/.exec(html.slice(pos, pos + 64));
    if (!acMatch) continue;
    const radix = parseInt(acMatch[1], 10);
    const count = parseInt(acMatch[2], 10);
    pos += acMatch[0].length;

    const kRes = readJsString(html, pos);
    if (!kRes) continue;
    const k = kRes.value.split("|");

    const dict = {};
    const limit = Math.max(count, k.length);
    for (let i = 0; i < limit; i++) {
      if (k[i]) dict[encodeBase(i, radix)] = k[i];
    }

    const decoded = pRes.value.replace(/\b[0-9a-zA-Z]+\b/g, function (word) {
      return Object.prototype.hasOwnProperty.call(dict, word) ? dict[word] : word;
    });
    unpackedList.push(decoded);
  }
  return unpackedList;
}

function findMedia(text, baseUrl) {
  if (!text) return "";
  const cleaned = decode(text)
    .replace(/\\u002f/gi, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\u003d/gi, "=")
    .replace(/\\u003f/gi, "?")
    .replace(/\\\\\//g, "/")
    .replace(/\\\//g, "/");

  const masterRe = /https?:\/\/[^\s"'`<>\\)\]}]+\/playlist\.m3u8(?:\?[^\s"'`<>\\)\]}]*)?/gi;
  let mm;
  while ((mm = masterRe.exec(cleaned)) !== null) {
    if (!RE_BAD_MEDIA.test(mm[0])) return mm[0];
  }

  const patterns = [
    /https?:\/\/[^\s"'`<>\\)\]}]+\.m3u8(?:\?[^\s"'`<>\\)\]}]*)?/gi,
    /\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'`<>\\)\]}]+\.m3u8(?:\?[^\s"'`<>\\)\]}]*)?/gi,
    /https?:\/\/[^\s"'`<>\\)\]}]+\.mp4(?:\?[^\s"'`<>\\)\]}]*)?/gi,
  ];
  for (let i = 0; i < patterns.length; i++) {
    let m;
    while ((m = patterns[i].exec(cleaned)) !== null) {
      const candidate = absolute(m[0], baseUrl);
      if (!RE_BAD_MEDIA.test(candidate)) return candidate;
    }
  }

  if (cleaned.indexOf("%3A%2F%2F") >= 0) {
    const encRe = /https?%3A%2F%2F[^\s"'`<>\\&]+?\.m3u8(?:%3F[^\s"'`<>\\&]*)?/gi;
    let em;
    while ((em = encRe.exec(cleaned)) !== null) {
      const candidate = decodeEscaped(em[0]);
      if (RE_ABS_HTTP.test(candidate) && !RE_BAD_MEDIA.test(candidate)) return candidate;
    }
  }

  return "";
}

function extractSurritUuidFallback(html) {
  const revM = /m3u8\|([0-9a-f]{12})\|([0-9a-f]{4})\|([0-9a-f]{4})\|([0-9a-f]{4})\|([0-9a-f]{8})/i.exec(html || "");
  if (revM) {
    return "https://surrit.com/" + [revM[5], revM[4], revM[3], revM[2], revM[1]].join("-") + "/playlist.m3u8";
  }
  const fwdM = /([0-9a-f]{8})\|([0-9a-f]{4})\|([0-9a-f]{4})\|([0-9a-f]{4})\|([0-9a-f]{12})\|[^'"]*surrit/i.exec(html || "");
  if (fwdM) {
    return "https://surrit.com/" + [fwdM[1], fwdM[2], fwdM[3], fwdM[4], fwdM[5]].join("-") + "/playlist.m3u8";
  }
  const directUuid = /surrit\.com\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(html || "");
  if (directUuid) {
    return "https://surrit.com/" + directUuid[1] + "/playlist.m3u8";
  }
  return "";
}

function extractIframes(html, baseUrl) {
  const urls = [];
  const seen = {};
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

function resolveFromHtml(html, pageUrl, depth) {
  if (!html || depth > 2) return null;

  // 1) 优先解包 Packer（最快路径，只扫脚本，不扫整页 HTML）
  const unpackedList = unpackAllPackers(html);
  for (let i = 0; i < unpackedList.length; i++) {
    const u = findMedia(unpackedList[i], pageUrl);
    if (u) {
      registerHost(u);
      return host.finishMedia({ url: u, referer: pageUrl });
    }
  }

  // 2) 快速 UUID 兜底
  const uuidUrl = extractSurritUuidFallback(html);
  if (uuidUrl) {
    registerHost(uuidUrl);
    return host.finishMedia({ url: uuidUrl, referer: pageUrl });
  }

  // 3) 扫描明文直链
  const direct = findMedia(html, pageUrl);
  if (direct) {
    registerHost(direct);
    return host.finishMedia({ url: direct, referer: pageUrl });
  }

  // 4) 兜底跟随非广告 iframe
  const iframes = extractIframes(html, pageUrl);
  for (let i = 0; i < iframes.length; i++) {
    try {
      const sub = fetchUrlDetail(iframes[i], pageUrl);
      if (/^\s*#EXTM3U/i.test(sub.body)) {
        registerHost(sub.finalUrl);
        return host.finishMedia({ url: sub.finalUrl, referer: pageUrl });
      }
      const res = resolveFromHtml(sub.body, sub.finalUrl, depth + 1);
      if (res) return res;
    } catch (e) { /* continue */ }
  }

  return null;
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

  // 优先直接复用 detail() 缓存的 HTML，实现点播秒解析
  const cachedRes = fetchVideoPage(id, false);
  let media = resolveFromHtml(cachedRes.body, cachedRes.finalUrl, 0);
  if (media) return media;

  // 若缓存页解析失败，强制刷新拉取一次兜底
  const freshRes = fetchVideoPage(id, true);
  media = resolveFromHtml(freshRes.body, freshRes.finalUrl, 0);
  if (media) return media;

  throw new Error(sourceName + "未找到播放地址（可能触发了站点风控/验证码）");
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
