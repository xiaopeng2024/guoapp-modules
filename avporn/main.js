"use strict";
// AVPORN (avporn.co) 站源:HTML/Nuxt SSR 解析。日本AV/国产AV小分类全提取+短视频/短剧/专题/合集(选集解析并按标题排序),备用域名自动切换。
const sourceName = "AVPORN";
const BASES = ["https://avporn.co", "https://avptop01.com", "https://ab.avptop08.com", "https://avptop19.com"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";
const MAX_GROUP_PAGES = 8;

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "jp3", name: "日本AV-无码影片", path: "/riben-av/?category=3", cat: 3 },
  { id: "jp4", name: "日本AV-中文字幕", path: "/riben-av/?category=4", cat: 4 },
  { id: "jp5", name: "日本AV-素人", path: "/riben-av/?category=5", cat: 5 },
  { id: "jp6", name: "日本AV-剧情", path: "/riben-av/?category=6", cat: 6 },
  { id: "jp7", name: "日本AV-人妻熟女", path: "/riben-av/?category=7", cat: 7 },
  { id: "jp8", name: "日本AV-制服", path: "/riben-av/?category=8", cat: 8 },
  { id: "jp9", name: "日本AV-职场OL", path: "/riben-av/?category=9", cat: 9 },
  { id: "jp10", name: "日本AV-角色扮演", path: "/riben-av/?category=10", cat: 10 },
  { id: "jp11", name: "日本AV-调教SM", path: "/riben-av/?category=11", cat: 11 },
  { id: "jp12", name: "日本AV-成人综艺", path: "/riben-av/?category=12", cat: 12 },
  { id: "jp13", name: "日本AV-魔镜号", path: "/riben-av/?category=13", cat: 13 },
  { id: "jp14", name: "日本AV-家庭乱伦", path: "/riben-av/?category=14", cat: 14 },
  { id: "jp31", name: "日本AV-NTR", path: "/riben-av/?category=31", cat: 31 },
  { id: "jp42", name: "日本AV-多人运动", path: "/riben-av/?category=42", cat: 42 },
  { id: "gc38", name: "国产AV-素人原创", path: "/guochan-av/?category=38", cat: 38 },
  { id: "gc35", name: "国产AV-国产自拍", path: "/guochan-av/?category=35", cat: 35 },
  { id: "gc40", name: "国产AV-探花系列", path: "/guochan-av/?category=40", cat: 40 },
  { id: "gc46", name: "国产AV-麻豆传媒", path: "/guochan-av/?category=46", cat: 46 },
  { id: "gc48", name: "国产AV-糖心vlog", path: "/guochan-av/?category=48", cat: 48 },
  { id: "gc59", name: "国产AV-AI换脸", path: "/guochan-av/?category=59", cat: 59 },
  { id: "gc36", name: "国产AV-情侣自拍", path: "/guochan-av/?category=36", cat: 36 },
  { id: "gc37", name: "国产AV-网红主播", path: "/guochan-av/?category=37", cat: 37 },
  { id: "gc60", name: "国产AV-三级片", path: "/guochan-av/?category=60", cat: 60 },
  { id: "gc39", name: "国产AV-剧情", path: "/guochan-av/?category=39", cat: 39 },
  { id: "gc41", name: "国产AV-偷拍", path: "/guochan-av/?category=41", cat: 41 },
  { id: "gc49", name: "国产AV-蜜桃传媒", path: "/guochan-av/?category=49", cat: 49 },
  { id: "gc50", name: "国产AV-星空传媒", path: "/guochan-av/?category=50", cat: 50 },
  { id: "gc51", name: "国产AV-天美传媒", path: "/guochan-av/?category=51", cat: 51 },
  { id: "gc52", name: "国产AV-香蕉视频", path: "/guochan-av/?category=52", cat: 52 },
  { id: "gc53", name: "国产AV-果冻传媒", path: "/guochan-av/?category=53", cat: 53 },
  { id: "gc54", name: "国产AV-杏吧原版", path: "/guochan-av/?category=54", cat: 54 },
  { id: "gc55", name: "国产AV-精东影业", path: "/guochan-av/?category=55", cat: 55 },
  { id: "short-video", name: "短视频", path: "/short-video/" },
  { id: "short-drama", name: "短剧", path: "/short-drama/" },
  { id: "topics", name: "专题", path: "/topics/" },
  { id: "collection", name: "合集", path: "/collection/" },
];

function orderedBases() {
  return [BASE].concat(BASES.filter((b) => b !== BASE));
}
function fetchUrl(url, referer) {
  const response = host.fetchText({
    url: url,
    headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", Referer: referer || BASE + "/" },
    timeoutMs: 30000, followRedirects: true,
  });
  return typeof response === "string" ? response : response.body;
}
function fetchHtml(path) {
  if (/^https?:\/\//i.test(String(path || ""))) {
    return fetchUrl(String(path), BASE + "/");
  }
  let lastError = null;
  for (const base of orderedBases()) {
    try {
      const response = host.fetchText({
        url: base + path,
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", Referer: base + "/" },
        timeoutMs: 30000, followRedirects: true,
      });
      BASE = base;
      return typeof response === "string" ? response : response.body;
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "请求失败");
}
function decode(text) {
  return String(text || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}
function stripTags(html) {
  return decode(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}
function cleanTitleText(text) {
  return decode(String(text || "")).replace(/\s+/g, " ").trim();
}
function absolute(ref) {
  if (!ref) return "";
  ref = decode(ref).trim();
  if (ref.indexOf("//") === 0) return "https:" + ref;
  if (/^https?:\/\//i.test(ref)) return ref;
  try { return host.resolveUrl(BASE + "/", ref); } catch (e) { return BASE + ref; }
}
function hostnameOf(url) {
  const m = /^https?:\/\/([^\/:?#]+)/i.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}
function registerHost(url) {
  const h = hostnameOf(url);
  if (!h || h.indexOf("avporn.") >= 0 || h.indexOf("avptop") >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

// ---- 解析 Nuxt SSR 数据,拿到真实封面与分类视频列表 ----
function readNuxt(html) {
  const m = /<script[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i.exec(String(html || ""));
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch (e) { return null; }
}
function resolveNuxt(arr) {
  const memo = {};
  function r(i, depth) {
    if (depth > 40) return undefined;
    if (typeof i !== "number") return i;
    if (i < 0 || i >= arr.length) return undefined;
    if (Object.prototype.hasOwnProperty.call(memo, i)) return memo[i];
    const v = arr[i];
    if (v === null || typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
    if (Array.isArray(v)) {
      if (v.length && typeof v[0] === "string" && /^(Reactive|ShallowReactive|Ref|ShallowRef|EmptyRef|EmptyShallowRef)$/.test(v[0])) {
        const val = v.length > 1 ? r(v[1], depth + 1) : undefined;
        memo[i] = val;
        return val;
      }
      const out = [];
      memo[i] = out;
      for (const x of v) out.push(r(x, depth + 1));
      return out;
    }
    if (typeof v === "object") {
      const out = {};
      memo[i] = out;
      for (const k in v) { if (Object.prototype.hasOwnProperty.call(v, k)) out[k] = r(v[k], depth + 1); }
      return out;
    }
    return v;
  }
  return r(0, 0);
}
function nuxtCovers(html) {
  const arr = readNuxt(html);
  const map = { id: {}, title: {}, titleById: {} };
  if (!arr) return map;
  const root = resolveNuxt(arr);
  const seen = {};
  function add(o) {
    if (!o || typeof o !== "object") return;
    const cover = typeof o.coverUrl === "string" ? o.coverUrl.trim() : (typeof o.cover === "string" ? o.cover.trim() : "");
    const id = o.id != null ? String(o.id) : "";
    const slug = o.slug != null ? String(o.slug) : "";
    const title = cleanTitleText(typeof o.title === "string" ? o.title : (typeof o.name === "string" ? o.name : ""));
    if (id && title && !map.titleById[id]) map.titleById[id] = title;
    if (slug && title && !map.titleById[slug]) map.titleById[slug] = title;
    if (!cover) return;
    const key = cover;
    if (id && !map.id[id]) map.id[id] = cover;
    if (slug && !map.id[slug]) map.id[slug] = cover;
    if (title && !map.title[title]) map.title[title] = cover;
    if (!seen[key]) seen[key] = cover;
  }
  const visited = typeof WeakSet === "function" ? new WeakSet() : null;
  function walk(o, depth) {
    if (!o || depth > 20) return;
    if (typeof o === "object") {
      if (visited) { if (visited.has(o)) return; visited.add(o); }
      if (!Array.isArray(o) && (typeof o.coverUrl === "string" || typeof o.cover === "string" || typeof o.title === "string")) add(o);
      for (const k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) walk(o[k], depth + 1); }
    }
  }
  walk(root, 0);
  return map;
}
function coverFor(covers, key, title) {
  if (!covers) return "";
  if (key && covers.id[String(key)]) return covers.id[String(key)];
  if (title && covers.title[title]) return covers.title[title];
  return "";
}

function isVideoRow(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const rawId = row.id != null ? row.id : row.videoId;
  if (rawId == null || !/^[0-9]+$/.test(String(rawId))) return false;
  const title = typeof row.title === "string" ? row.title.trim() : "";
  if (!title) return false;
  return typeof row.coverUrl === "string" ||
    typeof row.cover === "string" ||
    typeof row.duration === "number" ||
    typeof row.duration === "string" ||
    typeof row.sourceUrl === "string" ||
    typeof row.videoUrl === "string" ||
    typeof row.playUrl === "string" ||
    row.views != null ||
    row.viewCount != null;
}

function mapVideoRows(rows, categoryName) {
  const seen = {};
  const items = [];
  for (const row of rows) {
    if (!isVideoRow(row)) continue;
    const rawId = String(row.id != null ? row.id : row.videoId);
    const id = "videos-" + rawId;
    if (seen[id]) continue;
    seen[id] = true;
    const cover = absolute(row.coverUrl || row.cover || "");
    const title = cleanTitleText(row.title || id) || id;
    items.push({
      id: host.dramaId(id), source: host.source, sourceId: id,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "", cover, coverUrl: cover,
      totalEpisode: 1, episodeCount: 1,
    });
  }
  return items;
}

// 从分类页 SSR 的 __NUXT_DATA__ 中提取主视频列表（优先匹配 videos.items，跳过热门/推荐区块）
function extractNuxtVideos(html, categoryName, pageNum) {
  const arr = readNuxt(html);
  if (!arr) return null;
  const root = resolveNuxt(arr);
  if (!root) return null;

  const candidates = [];
  const visited = typeof WeakSet === "function" ? new WeakSet() : null;
  const skipKeyRe = /^(hot|recommend|related|popular|rank|ranking|banner|banners|ads?|slider|carousel|topVideos|latestHot)/i;

  function validRows(list) {
    if (!Array.isArray(list) || !list.length) return [];
    return list.filter(isVideoRow);
  }

  function walk(o, depth, parentKey) {
    if (!o || typeof o !== "object" || depth > 20) return;
    if (visited) {
      if (visited.has(o)) return;
      visited.add(o);
    }
    if (!Array.isArray(o)) {
      if (o.videos && typeof o.videos === "object" && !Array.isArray(o.videos) && Array.isArray(o.videos.items)) {
        const rows = validRows(o.videos.items);
        if (rows.length) {
          let score = 100;
          if (pageNum && (Number(o.videos.page) === pageNum || Number(o.videos.currentPage) === pageNum)) score += 10;
          candidates.push({ score, rows, meta: o.videos });
        }
      }
      const listProp = Array.isArray(o.items) ? o.items : (Array.isArray(o.list) ? o.list : null);
      if (listProp && !skipKeyRe.test(parentKey || "")) {
        const rows = validRows(listProp);
        if (rows.length) {
          const hasPaging = o.total != null || o.totalPages != null || o.lastPage != null ||
            o.page != null || o.currentPage != null || o.hasMore != null || o.pageSize != null;
          let score = parentKey === "videos" ? 100 : (hasPaging ? 80 : 60);
          if (pageNum && (Number(o.page) === pageNum || Number(o.currentPage) === pageNum)) score += 10;
          candidates.push({ score, rows, meta: o });
        }
      }
      for (const k in o) {
        if (Object.prototype.hasOwnProperty.call(o, k)) {
          if (skipKeyRe.test(k)) continue;
          walk(o[k], depth + 1, k);
        }
      }
    } else {
      if (!skipKeyRe.test(parentKey || "")) {
        const rows = validRows(o);
        if (rows.length >= 4) {
          candidates.push({ score: 50, rows, meta: null });
        }
      }
      for (let i = 0; i < o.length; i++) walk(o[i], depth + 1, parentKey);
    }
  }

  walk(root, 0, "");
  if (!candidates.length) return null;
  candidates.sort((a, b) => (b.score - a.score) || (b.rows.length - a.rows.length));
  const best = candidates[0];
  const items = mapVideoRows(best.rows, categoryName);
  if (!items.length) return null;

  let hasMore = items.length >= 12;
  const meta = best.meta;
  if (meta) {
    if (typeof meta.hasMore === "boolean") {
      hasMore = meta.hasMore;
    } else if (meta.totalPages != null) {
      hasMore = pageNum < Number(meta.totalPages);
    } else if (meta.lastPage != null) {
      hasMore = pageNum < Number(meta.lastPage);
    } else if (meta.total != null && meta.pageSize != null) {
      hasMore = pageNum * Number(meta.pageSize) < Number(meta.total);
    }
  }
  return { items, hasMore };
}

function scanCards(segmentHtml, covers, categoryName, allowKind) {
  const items = [], seen = {};
  const reservedSlugRe = /^(page|list|index|hot|new|latest|popular|all|category|categories|tag|tags|search|top|rank)$/i;
  const re = /href=["']\/(videos|short-video|short-drama|topic|topics|review|collection)\/([^"'?#\/]+)(?:\/[^"']*)?["']/g;
  let m;
  while ((m = re.exec(segmentHtml)) !== null) {
    const seg = m[1], raw = m[2];
    const isGroupSeg = seg === "topic" || seg === "topics" || seg === "review" || seg === "collection";
    if (isGroupSeg) {
      if (!/^[a-zA-Z0-9_-]+$/.test(raw) || reservedSlugRe.test(raw)) continue;
    } else {
      if (!/^[0-9]+$/.test(raw)) continue;
    }
    let kind, id;
    if (seg === "videos") { kind = "videos"; id = "videos-" + raw; }
    else if (seg === "short-video") { kind = "short-video"; id = "short-video-" + raw; }
    else if (seg === "short-drama") { kind = "short-drama"; id = "short-drama-" + raw; }
    else if (seg === "topic" || seg === "topics" || seg === "review") { kind = "topics"; id = "topics-" + raw; }
    else { kind = "collection"; id = "collection-" + raw; }
    if (allowKind && kind !== allowKind) continue;
    if (seen[id]) continue;
    const windowHtml = segmentHtml.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const src = /(?:data-src|data-original|src)=["']([^"']+)["']/i.exec(img[0]);
      const rawSrc = src ? src[1] : "";
      if (rawSrc && rawSrc.indexOf("blob:") !== 0 && rawSrc.indexOf("logo.") < 0) cover = absolute(rawSrc);
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? cleanTitleText(a[1]) : "";
    }
    if (!title) {
      const h = /<h[234][^>]*>([\s\S]*?)<\/h[234]>/i.exec(windowHtml);
      title = h ? stripTags(h[1]) : "";
    }
    if (!title && covers && covers.titleById && covers.titleById[raw]) {
      title = covers.titleById[raw];
    }
    const nuxtCover = coverFor(covers, raw, title);
    if (!cover) cover = nuxtCover ? absolute(nuxtCover) : "";
    if (!title) title = id;
    const ep = /(?:全|共)\s*(\d+)\s*(?:集|部|个视频|个影片|视频|影片)/.exec(windowHtml) || /(\d+)\s*(?:部影片|个视频|集)/.exec(windowHtml);
    const total = ep ? Math.max(1, Number(ep[1])) : 1;
    const drama = {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "", cover, coverUrl: cover,
      totalEpisode: total, episodeCount: total,
    };
    seen[id] = drama;
    items.push(drama);
  }
  return items;
}

function parseCards(html, categoryName, allowKind) {
  const fullHtml = String(html || "");
  const covers = nuxtCovers(fullHtml);
  const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(fullHtml);
  if (mainMatch) {
    const mainItems = scanCards(mainMatch[1], covers, categoryName, allowKind);
    if (mainItems.length) return mainItems;
  }
  const filtered = scanCards(fullHtml, covers, categoryName, allowKind);
  if (filtered.length || !allowKind) return filtered;
  return scanCards(fullHtml, covers, categoryName, "");
}

function findCategory(category) {
  if (category == null || category === "") return null;
  let key = category;
  if (typeof key === "object") {
    key = key.id != null ? key.id : (key.key != null ? key.key : (key.value != null ? key.value : key.name));
  }
  const s = String(key == null ? "" : key).trim();
  if (!s) return null;
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    if (c.id === s || c.name === s || c.path === s || (c.cat != null && String(c.cat) === s)) {
      return c;
    }
  }
  return null;
}

function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || category == null || !!findCategory(category);
}

function buildPagePath(basePath, pageNum) {
  if (pageNum <= 1) return basePath;
  return basePath + (basePath.indexOf("?") >= 0 ? "&page=" : "?page=") + pageNum;
}

function apiGet(path, referer) {
  let lastError = null;
  for (const base of orderedBases()) {
    try {
      const ref = referer ? String(referer).replace(/^https?:\/\/[^\/]+/i, base) : base + "/";
      const response = host.fetch({
        method: "GET", url: base + path,
        headers: { "User-Agent": UA, Accept: "application/json", Referer: ref },
        timeoutMs: 20000,
      });
      const body = typeof response === "string" ? response : response.body;
      const data = JSON.parse(body);
      BASE = base;
      return data;
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "接口请求失败");
}

function catalogPage(page, category) {
  if (page && typeof page === "object") {
    category = page.category != null ? page.category : (page.categoryId != null ? page.categoryId : category);
    page = page.page != null ? page.page : 1;
  }
  const pageNum = Math.max(1, Number(page) || 1);
  const entry = findCategory(category) || CATEGORIES[0];
  const path = buildPagePath(entry.path, pageNum);

  if (entry.cat) {
    // 1) 优先拉取分类页 SSR HTML，直接提取该分类真实的 videos.items，避免接口参数名不匹配导致全部分类返回同一列表
    const html = fetchHtml(path);
    const nuxtRes = extractNuxtVideos(html, entry.name, pageNum);
    if (nuxtRes && nuxtRes.items.length) return nuxtRes;

    // 2) SSR 数据结构变化时，回退到 HTML 卡片解析
    const cardItems = parseCards(html, entry.name, "videos");
    if (cardItems.length) return { items: cardItems, hasMore: cardItems.length >= 12 };

    // 3) 兜底接口请求（同时兼容 categoryId 与 category 参数）
    const reply = apiGet(
      "/api/v1/video/list?page=" + pageNum + "&categoryId=" + entry.cat + "&category=" + entry.cat,
      BASE + entry.path
    );
    const rows = (reply && reply.data && reply.data.videos && reply.data.videos.items) || [];
    const items = mapVideoRows(rows, entry.name);
    return { items, hasMore: items.length >= 14 };
  }

  const items = parseCards(fetchHtml(path), entry.name, entry.id);
  return { items, hasMore: items.length >= 8 };
}

function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const pageNum = Math.max(1, Number(page) || 1);
  const path = "/search/?q=" + encodeURIComponent(q) + "&tab=video" + (pageNum > 1 ? "&page=" + pageNum : "");
  const items = parseCards(fetchHtml(path), "", "");
  return { items, hasMore: items.length >= 8 };
}

function splitId(id) {
  id = String(id || "");
  if (id.indexOf("short-video-") === 0) return { kind: "short-video", rest: id.slice("short-video-".length) };
  if (id.indexOf("short-drama-") === 0) return { kind: "short-drama", rest: id.slice("short-drama-".length) };
  const parts = id.split("-");
  const kind = parts[0], rest = parts.slice(1).join("-");
  if (kind === "short") return { kind: "short-drama", rest: rest.replace(/^drama-/, "") };
  return { kind: kind, rest: rest };
}
function detailPath(id, ep) {
  const sp = splitId(id);
  const kind = sp.kind, rest = sp.rest;
  if (kind === "short-video") return "/short-video/" + rest + "/";
  if (kind === "short-drama") return "/short-drama/" + rest.replace(/^drama-/, "") + "/ep-" + ep + "/";
  if (kind === "topics" || kind === "topic") return "/topic/" + rest + "/";
  if (kind === "collection") return "/collection/" + rest + "/";
  return "/" + kind + "/" + rest + "/";
}
function apiDetailPaths(id) {
  const sp = splitId(id);
  const kind = sp.kind, rest = sp.rest;
  if (kind === "videos") return ["/api/v1/video/" + rest];
  if (kind === "short-video") return ["/api/v1/short-video/" + rest];
  if (kind === "topics" || kind === "topic") return ["/api/v1/review/" + rest, "/api/v1/topic/" + rest];
  if (kind === "collection") return ["/api/v1/collection/" + rest];
  return [];
}

// ---- 专题/合集可播放链接提取 & 按链接标题自然排序 ----
const GROUP_SKIP_KEY_RE = /^(hot|recommend|related|popular|rank|ranking|banner|banners|ads?|slider|carousel|topVideos|latestHot|sidebar|footer|nav|menu|categories|category|tags|tag|comments|comment|actors?|actress(?:es)?|stars?|authors?|users?|topics|collections|reviews|hotTopics|relatedCollections|relatedTopics|moreCollections|moreTopics|pagination|seo|meta|breadcrumbs?)/i;
const GENERIC_LINK_TITLE_RE = /^(播放|观看|立即观看|点击观看|查看详情|详情|立即播放|HD|高清|免费|中字|无码|\d{1,2}:\d{2}(?::\d{2})?|\d+(?:\.\d+)?[万千kKwW]?)$/i;

function isBetterTitle(nextTitle, curTitle, fallbackKey) {
  const n = cleanTitleText(nextTitle);
  const c = cleanTitleText(curTitle);
  if (!n) return false;
  if (!c) return true;
  if (c === fallbackKey && n !== fallbackKey) return true;
  if (GENERIC_LINK_TITLE_RE.test(c) && !GENERIC_LINK_TITLE_RE.test(n)) return true;
  return false;
}

function registerGroupPlayItem(store, chapterKey, title, priority) {
  if (!chapterKey) return false;
  const clean = cleanTitleText(title);
  const existed = store.map[chapterKey];
  if (!existed) {
    const item = {
      chapterKey: chapterKey,
      title: clean || chapterKey,
      priority: priority || 0,
    };
    store.map[chapterKey] = item;
    store.list.push(item);
    return true;
  }
  if (clean && !GENERIC_LINK_TITLE_RE.test(clean)) {
    if ((priority || 0) > existed.priority || isBetterTitle(clean, existed.title, chapterKey)) {
      existed.title = clean;
      existed.priority = Math.max(existed.priority, priority || 0);
    }
  }
  return false;
}

function parsePlayableHref(href) {
  const raw = decode(String(href || "")).trim();
  if (!raw || raw.indexOf("javascript:") === 0 || raw.charAt(0) === "#") return null;
  const internal = /(?:^|https?:\/\/[^\/]+)\/(videos?|short-video|short-drama)\/([0-9]+)(?:\/ep-([0-9]+))?(?:\/|[?#]|$)/i.exec(raw);
  if (internal) {
    const seg = internal[1].toLowerCase();
    const num = internal[2];
    if (seg === "video" || seg === "videos") {
      return { chapterKey: "ref-videos-" + num, rawId: num, kind: "videos" };
    }
    if (seg === "short-video") {
      return { chapterKey: "ref-short-video-" + num, rawId: num, kind: "short-video" };
    }
    const ep = internal[3] ? Math.max(1, Number(internal[3])) : 1;
    return { chapterKey: "ref-short-drama-" + num + "-ep-" + ep, rawId: num, kind: "short-drama" };
  }
  if (/\.(?:m3u8|mp4)(?:[?#]|$)/i.test(raw) && !/vod\.jpg|preview|trailer/i.test(raw)) {
    const abs = absolute(raw);
    if (/^https?:\/\//i.test(abs)) {
      return { chapterKey: "url-" + encodeURIComponent(abs), rawId: "", kind: "url" };
    }
  }
  return null;
}

function inferRowChapterKey(row, parentKey) {
  if (!row || typeof row !== "object") return null;
  const linkField = row.url || row.href || row.path || row.link;
  if (typeof linkField === "string") {
    const parsed = parsePlayableHref(linkField);
    if (parsed) return parsed.chapterKey;
  }
  const rawId = row.id != null ? row.id : row.videoId;
  if (rawId != null && /^[0-9]+$/.test(String(rawId))) {
    const typeHint = String(row.type || row.kind || row.mediaType || row.categoryType || parentKey || "").toLowerCase();
    if (/short[-_ ]?video|shortvideo/.test(typeHint)) {
      return "ref-short-video-" + String(rawId);
    }
    if (/short[-_ ]?drama|shortdrama/.test(typeHint)) {
      const ep = row.episode || row.ep || 1;
      return "ref-short-drama-" + String(rawId) + "-ep-" + Math.max(1, Number(ep) || 1);
    }
    return "ref-videos-" + String(rawId);
  }
  const direct = row.sourceUrl || row.videoUrl || row.playUrl || row.m3u8Url;
  if (typeof direct === "string" && direct.trim() && !/vod\.jpg|preview|trailer/i.test(direct)) {
    const abs = absolute(direct);
    if (/^https?:\/\//i.test(abs)) return "url-" + encodeURIComponent(abs);
  }
  return null;
}

function stripNoiseHtml(html) {
  let s = String(html || "");
  s = s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
       .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
       .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ");
  const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(s);
  if (mainMatch) {
    s = mainMatch[1];
  } else {
    s = s.replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, " ")
         .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, " ")
         .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, " ")
         .replace(/<aside\b[^>]*>[\s\S]*?<\/aside>/gi, " ");
  }
  const recRe = /<(?:h[1-6]|div|section|p|span)[^>]*>\s*(?:相关推荐|猜你喜欢|热门推荐|热门视频|更多推荐|相关视频|推荐视频|更多合集|更多专题|相关合集|相关专题)\s*<\/(?:h[1-6]|div|section|p|span)>/i;
  const recMatch = recRe.exec(s);
  if (recMatch && recMatch.index > 100) {
    s = s.slice(0, recMatch.index);
  }
  return s;
}

function extractGroupLinksFromHtml(html, store, titleById) {
  let added = 0;
  const segment = stripNoiseHtml(html);
  const aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = aRe.exec(segment)) !== null) {
    const attrs = m[1] || "";
    const inner = m[2] || "";
    const hrefMatch = /\bhref=["']([^"']+)["']/i.exec(attrs);
    if (!hrefMatch) continue;
    const parsed = parsePlayableHref(hrefMatch[1]);
    if (!parsed) continue;

    let title = "";
    const nuxtTitle = (parsed.rawId && titleById && titleById[parsed.rawId]) ? cleanTitleText(titleById[parsed.rawId]) : "";
    const attrTitleMatch = /\btitle=["']([^"']+)["']/i.exec(attrs);
    const attrTitle = attrTitleMatch ? cleanTitleText(attrTitleMatch[1]) : "";
    const hMatch = /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i.exec(inner);
    const hTitle = hMatch ? stripTags(hMatch[1]) : "";
    const imgAltMatch = /<img[^>]*\balt=["']([^"']+)["']/i.exec(inner);
    const imgAlt = imgAltMatch ? cleanTitleText(imgAltMatch[1]) : "";
    const innerClean = stripTags(inner).replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, " ").replace(/\s+/g, " ").trim();

    if (nuxtTitle && !GENERIC_LINK_TITLE_RE.test(nuxtTitle)) title = nuxtTitle;
    else if (hTitle && !GENERIC_LINK_TITLE_RE.test(hTitle)) title = hTitle;
    else if (attrTitle && !GENERIC_LINK_TITLE_RE.test(attrTitle)) title = attrTitle;
    else if (imgAlt && !GENERIC_LINK_TITLE_RE.test(imgAlt)) title = imgAlt;
    else if (innerClean && !GENERIC_LINK_TITLE_RE.test(innerClean)) title = innerClean;

    // <a> 仅包裹封面图时，向后查找相邻卡片标题
    if (!title) {
      const after = segment.slice(m.index + m[0].length, m.index + m[0].length + 600);
      const nextA = after.search(/<a\b/i);
      const localAfter = nextA >= 0 ? after.slice(0, nextA) : after;
      const ah = /<h[2-5][^>]*>([\s\S]*?)<\/h[2-5]>/i.exec(localAfter);
      if (ah) title = stripTags(ah[1]);
    }
    if (registerGroupPlayItem(store, parsed.chapterKey, title || parsed.chapterKey, nuxtTitle ? 2 : 1)) {
      added++;
    }
  }
  return added;
}

function collectGroupItemsFromObject(root, store, selfDetailObj) {
  let added = 0;
  let totalPages = 1;
  if (!root || typeof root !== "object") return { added: 0, totalPages: 1 };
  const visited = typeof WeakSet === "function" ? new WeakSet() : null;

  function updatePaging(obj) {
    if (!obj || typeof obj !== "object") return;
    if (obj.totalPages != null && Number(obj.totalPages) > totalPages) totalPages = Number(obj.totalPages);
    if (obj.lastPage != null && Number(obj.lastPage) > totalPages) totalPages = Number(obj.lastPage);
    if (obj.total != null && obj.pageSize != null && Number(obj.pageSize) > 0) {
      const calc = Math.ceil(Number(obj.total) / Number(obj.pageSize));
      if (calc > totalPages) totalPages = calc;
    }
    if (obj.hasMore === true && totalPages < 2) totalPages = 2;
  }

  function walk(o, depth, parentKey, inList) {
    if (!o || typeof o !== "object" || depth > 20) return;
    if (visited) {
      if (visited.has(o)) return;
      visited.add(o);
    }
    if (Array.isArray(o)) {
      for (let i = 0; i < o.length; i++) {
        const el = o[i];
        if (el && typeof el === "object" && !Array.isArray(el) && el !== selfDetailObj) {
          if (isVideoRow(el) || typeof el.sourceUrl === "string" || typeof el.videoUrl === "string" || typeof el.playUrl === "string") {
            const key = inferRowChapterKey(el, parentKey);
            const title = cleanTitleText(el.title || el.name || "");
            if (key && title && registerGroupPlayItem(store, key, title, 3)) {
              added++;
            }
          }
        }
        walk(el, depth + 1, parentKey, true);
      }
      return;
    }

    // 检查分页元数据
    if (Array.isArray(o.items) || Array.isArray(o.list) || Array.isArray(o.videos)) {
      updatePaging(o);
    }
    // 专题/图文内容里内嵌的 HTML 视频链接
    if (typeof o.content === "string" && o.content.indexOf("href=") >= 0) {
      added += extractGroupLinksFromHtml(o.content, store, null);
    }
    if (typeof o.html === "string" && o.html.indexOf("href=") >= 0) {
      added += extractGroupLinksFromHtml(o.html, store, null);
    }
    // 如果是独立播放对象（且不是专题/合集自身不含直链的元数据）
    if (o !== selfDetailObj && inList && isVideoRow(o)) {
      const key = inferRowChapterKey(o, parentKey);
      const title = cleanTitleText(o.title || o.name || "");
      if (key && title && registerGroupPlayItem(store, key, title, 3)) {
        added++;
      }
    } else if (o === selfDetailObj) {
      const direct = o.sourceUrl || o.videoUrl || o.playUrl || o.m3u8Url;
      if (typeof direct === "string" && direct.trim() && !/vod\.jpg|preview|trailer/i.test(direct)) {
        const abs = absolute(direct);
        if (/^https?:\/\//i.test(abs)) {
          if (registerGroupPlayItem(store, "url-" + encodeURIComponent(abs), o.title || o.name || "HD", 3)) {
            added++;
          }
        }
      }
    }

    for (const k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      if (GROUP_SKIP_KEY_RE.test(k)) continue;
      walk(o[k], depth + 1, k, inList);
    }
  }

  walk(root, 0, "", false);
  return { added: added, totalPages: totalPages };
}

function detectHtmlMaxPage(html) {
  let maxPage = 1;
  const segment = stripNoiseHtml(html);
  const re = /[?&]page=(\d+)/gi;
  let m;
  while ((m = re.exec(segment)) !== null) {
    const p = Number(m[1]);
    if (p > maxPage && p <= 50) maxPage = p;
  }
  return maxPage;
}

// 选集按链接标题自然排序（兼容中文拼音与数字序号）
function compareByLinkTitle(a, b) {
  const ta = cleanTitleText(a && a.title);
  const tb = cleanTitleText(b && b.title);
  if (ta !== tb) {
    const re = /(\d+|\D+)/g;
    const pa = ta.match(re) || [];
    const pb = tb.match(re) || [];
    const len = Math.min(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      if (pa[i] === pb[i]) continue;
      const isNumA = /^\d+$/.test(pa[i]);
      const isNumB = /^\d+$/.test(pb[i]);
      if (isNumA && isNumB) {
        const diff = Number(pa[i]) - Number(pb[i]);
        if (diff !== 0) return diff;
        if (pa[i].length !== pb[i].length) return pa[i].length - pb[i].length;
        continue;
      }
      try {
        const cmp = pa[i].localeCompare(pb[i], "zh-CN", { sensitivity: "base" });
        if (cmp !== 0) return cmp;
      } catch (e) { /* 回退字典序 */ }
      return pa[i] < pb[i] ? -1 : 1;
    }
    if (pa.length !== pb.length) return pa.length - pb.length;
  }
  const ka = String((a && a.chapterKey) || "");
  const kb = String((b && b.chapterKey) || "");
  return ka < kb ? -1 : (ka > kb ? 1 : 0);
}

function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const sp = splitId(id);
  const kind = sp.kind, rest = sp.rest.replace(/^drama-/, "");
  const isGroup = kind === "topics" || kind === "topic" || kind === "collection";
  let title = id, cover = "", desc = "";
  let html = "";
  let actualPagePath = detailPath(id, 1);

  const groupStore = { map: {}, list: [] };
  let usedApiPath = "";
  let apiTotalPages = 1;

  // 1) 优先走官方接口拿真实封面与专题/合集内视频列表
  const apiCandidates = apiDetailPaths(id);
  for (let i = 0; i < apiCandidates.length; i++) {
    const apiPath = apiCandidates[i];
    try {
      const reply = apiGet(apiPath, BASE + actualPagePath);
      const data = reply && reply.data;
      const d = data && (data.detail || data.info || data.collection || data.topic || data.review);
      if (d) {
        title = cleanTitleText(d.title || d.name || title) || title;
        cover = d.coverUrl || d.cover || cover;
        desc = cleanTitleText(d.description || d.summary || desc);
      }
      if (isGroup && data) {
        const res = collectGroupItemsFromObject(data, groupStore, d);
        if (res.totalPages > apiTotalPages) apiTotalPages = res.totalPages;
      }
      usedApiPath = apiPath;
      if (d || (isGroup && groupStore.list.length > 0)) break;
    } catch (e) { /* 尝试备用接口或回退 HTML */ }
  }

  // 专题/合集接口若存在多页，继续拉取后续分页
  if (isGroup && usedApiPath && apiTotalPages > 1) {
    const maxP = Math.min(apiTotalPages, MAX_GROUP_PAGES);
    for (let p = 2; p <= maxP; p++) {
      try {
        const reply = apiGet(buildPagePath(usedApiPath, p), BASE + actualPagePath);
        const data = reply && reply.data;
        if (!data) break;
        const d = data.detail || data.info || data.collection || data.topic || data.review;
        const res = collectGroupItemsFromObject(data, groupStore, d);
        if (res.added === 0) break;
      } catch (e) { break; }
    }
  }

  // 2) 抓详情 HTML:补章节数、封面，以及解析专题/合集页面中的全部播放链接
  try {
    html = fetchHtml(actualPagePath);
  } catch (e) {
    html = "";
    if (kind === "topics" || kind === "topic") {
      try {
        actualPagePath = "/topics/" + rest + "/";
        html = fetchHtml(actualPagePath);
      } catch (e2) { html = ""; }
    }
  }

  const covers = html ? nuxtCovers(html) : null;
  if (!cover && covers) {
    const c = coverFor(covers, rest, title);
    if (c) cover = c;
  }
  if (html) {
    if (!title || title === id) {
      const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || /<title>([^<]+)<\/title>/i.exec(html);
      if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;
    }
    if (!desc) {
      const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
      if (ogd) desc = cleanTitleText(ogd[1]);
    }
    if (!cover) {
      const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
      if (og && !/og-share\.jpg/i.test(og[1])) cover = absolute(og[1]);
    }

    if (isGroup) {
      const nuxtArr = readNuxt(html);
      const nuxtRoot = nuxtArr ? resolveNuxt(nuxtArr) : null;
      let htmlMaxPage = detectHtmlMaxPage(html);
      if (nuxtRoot) {
        const nuxtRes = collectGroupItemsFromObject(nuxtRoot, groupStore, null);
        if (nuxtRes.totalPages > htmlMaxPage) htmlMaxPage = nuxtRes.totalPages;
      }
      extractGroupLinksFromHtml(html, groupStore, covers && covers.titleById);

      // 页面存在分页时，继续解析后续页的播放链接
      const maxHtmlP = Math.min(htmlMaxPage, MAX_GROUP_PAGES);
      for (let p = 2; p <= maxHtmlP; p++) {
        try {
          const pageHtml = fetchHtml(buildPagePath(actualPagePath, p));
          const pageCovers = nuxtCovers(pageHtml);
          let pageAdded = 0;
          const pArr = readNuxt(pageHtml);
          const pRoot = pArr ? resolveNuxt(pArr) : null;
          if (pRoot) pageAdded += collectGroupItemsFromObject(pRoot, groupStore, null).added;
          pageAdded += extractGroupLinksFromHtml(pageHtml, groupStore, pageCovers && pageCovers.titleById);
          if (pageAdded === 0) break;
        } catch (e) { break; }
      }
    }
  }
  cover = absolute(cover);

  let chapters = [{ id: host.chapterId(id, "auto-1"), source: host.source, title: "HD", currentEpisode: 1 }];
  if (isGroup && groupStore.list.length > 0) {
    // 专题/合集选集直接按链接标题排序
    const sorted = groupStore.list.slice().sort(compareByLinkTitle);
    chapters = sorted.map((item, idx) => ({
      id: host.chapterId(id, item.chapterKey),
      source: host.source,
      title: item.title,
      currentEpisode: idx + 1,
    }));
  } else {
    const epLinks = html.match(/\/ep-(\d+)\//g) || [];
    if (epLinks.length) {
      const maxEp = Math.max.apply(null, epLinks.map((x) => Number(x.replace(/\D/g, ""))));
      if (maxEp > 1) {
        chapters = [];
        for (let i = 1; i <= maxEp; i++) {
          chapters.push({ id: host.chapterId(id, "ep-" + i), source: host.source, title: "第" + i + "集", currentEpisode: i });
        }
      }
    }
  }

  const drama = {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, desc, intro: desc, description: desc,
    totalEpisode: chapters.length, episodeCount: chapters.length,
  };
  return { drama, chapters };
}

function findMedia(html) {
  const text = decode(html).replace(/\\\//g, "/");
  const patterns = [
    /https?:\/\/[^\s"'<>]+\.m3u8(?:\?[^\s"'<>]*)?/gi,
    /https?:\/\/[^\s"'<>]+\.mp4(?:\?[^\s"'<>]*)?/gi,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      if (/vod\.jpg|preview|trailer/i.test(m[0])) continue;
      return m[0];
    }
  }
  return "";
}

function findMediaInNuxt(html) {
  const arr = readNuxt(html);
  if (!arr) return "";
  const root = resolveNuxt(arr);
  if (!root) return "";
  const visited = typeof WeakSet === "function" ? new WeakSet() : null;
  let found = "";
  function walk(o, depth) {
    if (found || !o || typeof o !== "object" || depth > 20) return;
    if (visited) {
      if (visited.has(o)) return;
      visited.add(o);
    }
    if (!Array.isArray(o)) {
      const cand = o.sourceUrl || o.videoUrl || o.playUrl || o.m3u8Url;
      if (typeof cand === "string" && cand.trim() && !/vod\.jpg|preview|trailer/i.test(cand)) {
        const abs = absolute(cand);
        if (/^https?:\/\//i.test(abs)) {
          found = abs;
          return;
        }
      }
    }
    for (const k in o) {
      if (Object.prototype.hasOwnProperty.call(o, k)) walk(o[k], depth + 1);
      if (found) return;
    }
  }
  walk(root, 0);
  return found;
}

function resolvePlayableTarget(targetId, ep, refererPath) {
  const sp = splitId(targetId);
  const kind = sp.kind;
  const rest = sp.rest;
  const epNum = Math.max(1, Number(ep) || 1);
  const playPath = detailPath(targetId, epNum);
  const refUrl = BASE + (refererPath || playPath);

  if (kind === "videos") {
    try {
      const reply = apiGet("/api/v1/video/" + rest, refUrl);
      const d = reply && reply.data && (reply.data.detail || reply.data);
      let url = d && (d.sourceUrl || d.videoUrl || d.playUrl || d.m3u8Url);
      if (url && typeof url === "string") {
        url = absolute(url);
        if (/^https?:\/\//i.test(url)) {
          registerHost(url);
          return host.finishMedia({ url, referer: BASE + playPath });
        }
      }
    } catch (e) { /* 接口失败时回退 HTML 解析 */ }
  }

  if (kind === "short-video") {
    try {
      const reply = apiGet("/api/v1/short-video/" + rest, refUrl);
      const d = reply && reply.data && (reply.data.detail || reply.data);
      let url = d && (d.sourceUrl || d.videoUrl || d.playUrl || d.m3u8Url);
      if (url && typeof url === "string") {
        url = absolute(url);
        if (/^https?:\/\//i.test(url)) {
          registerHost(url);
          return host.finishMedia({ url, referer: BASE + playPath });
        }
      }
    } catch (e) { /* 接口失败时回退 HTML 解析 */ }
  }

  const html = fetchHtml(playPath);
  let url = findMediaInNuxt(html) || findMedia(html);
  if (!url) {
    const iframe = /<iframe[^>]+src=["']([^"']+)["']/i.exec(html);
    if (iframe) {
      const iframeUrl = absolute(decode(iframe[1]));
      registerHost(iframeUrl);
      url = findMedia(fetchUrl(iframeUrl, BASE + playPath));
    }
  }
  if (!url) throw new Error(sourceName + "未找到播放地址");
  url = absolute(url);
  registerHost(url);
  return host.finishMedia({ url, referer: BASE + playPath });
}

function resolveMedia(task) {
  let id = "";
  if (task && task.dramaId) id = String(task.dramaId).split(":").slice(1).join(":");
  id = id.trim();
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");
  const chapterKey = task && task.chapter && task.chapter.id
    ? String(task.chapter.id).split(":").slice(2).join(":") : "";

  // 1) 专题/合集内解析出的直链播放地址
  if (chapterKey.indexOf("url-") === 0) {
    const directUrl = absolute(decodeURIComponent(chapterKey.slice(4)));
    registerHost(directUrl);
    return host.finishMedia({ url: directUrl, referer: BASE + detailPath(id, 1) });
  }

  // 2) 专题/合集内解析出的影片/短视频/短剧链接
  if (chapterKey.indexOf("ref-") === 0) {
    const ref = chapterKey.slice(4);
    const dramaEp = /^short-drama-(.+)-ep-(\d+)$/.exec(ref);
    if (dramaEp) {
      return resolvePlayableTarget("short-drama-" + dramaEp[1], Number(dramaEp[2]), detailPath(id, 1));
    }
    return resolvePlayableTarget(ref, 1, detailPath(id, 1));
  }

  // 3) 常规影片/短剧播放
  const epMatch = /^ep-(\d+)$/.exec(chapterKey);
  return resolvePlayableTarget(id, epMatch ? Number(epMatch[1]) : 1, detailPath(id, epMatch ? Number(epMatch[1]) : 1));
}

function coverDecrypt() {
  return {
    type: "aes-cbc",
    key: "ea19c21e85d768da4165f5964ab886b2",
    iv: "f4d53ecbc273901e0d9cd7848233c702",
    padding: "pkcs7",
  };
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia, coverDecrypt };
