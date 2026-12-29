"use strict";
// XOJAV (xojav.tv) 站源:HTML 解析。三大分类:所有分類(子分类动态解析)/最近更新/熱門影片。
const sourceName = "XOJAV";
const BASES = ["https://xojav.tv", "https://18jav.tv"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

function fetchHtml(path) {
  let lastError = null;
  for (const base of BASES) {
    try {
      const body = fetchOnce(base + path, base);
      BASE = base;
      return body;
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "请求失败");
}
function fetchOnce(url, base) {
  const response = host.fetchText({
    url,
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml",
      Referer: base + "/",
      "X-Requested-With": "XMLHttpRequest",
    },
    timeoutMs: 30000, followRedirects: true,
  });
  const body = typeof response === "string" ? response : response.body;
  if (/Just a moment|challenge-platform|turnstile/i.test(body) && body.indexOf("/videos/") < 0) {
    throw new Error(sourceName + "被 Cloudflare 验证拦截，请稍后再试");
  }
  return body;
}
function decode(text) {
  return String(text || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}
function stripTags(html) {
  return decode(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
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
  if (!h || h === "xojav.tv" || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

// ---- 分类:最近更新/熱門影片 + 所有分類页动态解析的全部子分类 ----
const TOP = [
  { id: "latest", name: "最近更新", path: "/latest-updates" },
  { id: "hot", name: "熱門影片", path: "/hot" },
];
let categoryCache = null;
function categories(force) {
  if (categoryCache && !force) return categoryCache;
  const list = TOP.map((c) => ({ id: c.id, name: c.name }));
  try {
    const html = fetchHtml("/categories");
    // 按 h2 分组切分,组内取 /categories/slug 与 /tags/slug 链接
    const parts = html.split(/<h2[^>]*>/i);
    for (let i = 1; i < parts.length; i++) {
      const group = stripTags(parts[i].split(/<\/h2>/i)[0]).replace(/按/, "");
      const re = /<a[^>]+href=["'](?:https?:\/\/xojav\.tv)?\/(categories|tags)\/([a-z0-9-]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = re.exec(parts[i])) !== null) {
        const name = stripTags(m[3]).replace(/\s*\d[\d,]*\s*$/, "").trim();
        if (!name) continue;
        const id = (m[1] === "categories" ? "cat-" : "tag-") + m[2];
        if (list.some((c) => c.id === id && c.name.indexOf(name) >= 0)) continue;
        list.push({ id, name: group ? group + "·" + name : name });
      }
    }
  } catch (e) {
    if (list.length <= TOP.length) throw e;
  }
  categoryCache = list;
  return list;
}
function validCategory(category) {
  if (category === "") return true;
  return /^(latest|hot|cat-[a-z0-9-]+|tag-[a-z0-9-]+)$/.test(category);
}
function pathOf(category) {
  if (!category || category === "latest") return "/latest-updates";
  if (category === "hot") return "/hot";
  if (category.indexOf("cat-") === 0) return "/categories/" + category.slice(4);
  if (category.indexOf("tag-") === 0) return "/tags/" + category.slice(4);
  return "/latest-updates";
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /<a[^>]+href=["'](?:https?:\/\/xojav\.tv)?\/videos\/([a-z0-9][a-z0-9-]{1,60})["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const slug = m[1], inner = m[2];
    const img = /<img[^>]+>/i.exec(inner);
    let cover = "", alt = "";
    if (img) {
      const ds = /data-src=["']([^"']+)["']/i.exec(img[0]);
      const src = /src=["']([^"']+)["']/i.exec(img[0]);
      cover = absolute((ds && ds[1]) || (src && src[1]) || "");
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      alt = a ? decode(a[1]).trim() : "";
    }
    const text = stripTags(inner);
    if (seen[slug]) {
      const prev = seen[slug];
      if ((!prev.title || prev.title === slug) && text) { prev.title = text; prev.name = text; }
      if (!prev.cover && cover) { prev.cover = cover; prev.coverUrl = cover; }
      continue;
    }
    const title = alt || text || slug;
    const drama = {
      id: host.dramaId(slug), source: host.source, sourceId: slug,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "",
      cover: cover || ("https://cdn.18jav.tv/storage/" + slug + "/320_180.jpg"),
      remark: slug.toUpperCase(), totalEpisode: 1, episodeCount: 1,
    };
    drama.coverUrl = drama.cover;
    seen[slug] = drama;
    items.push(drama);
  }
  return items;
}
function listPage(path, page, categoryName) {
  const html = fetchHtml(path + (page > 1 ? "?page=" + page : ""));
  const items = parseCards(html, categoryName);
  return { items, hasMore: items.length >= 20 };
}
function catalogPage(page, category) {
  let name = "";
  if (categoryCache) {
    const entry = categoryCache.filter((c) => c.id === category)[0];
    if (entry) name = entry.name;
  }
  return listPage(pathOf(category), page, name);
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  return listPage("/search/" + encodeURIComponent(q) + "/", page, "");
}
function detail(sourceId) {
  const slug = String(sourceId || "").trim().toLowerCase();
  if (!slug) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/videos/" + encodeURIComponent(slug));
  let title = slug;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (h1) title = stripTags(h1[1]) || slug;
  let cover = "https://cdn.18jav.tv/storage/" + slug + "/320_180.jpg";
  const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (og) cover = absolute(og[1]);
  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();
  const drama = {
    id: host.dramaId(slug), source: host.source, sourceId: slug,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, remark: slug.toUpperCase(),
    desc, intro: desc, description: desc, totalEpisode: 1, episodeCount: 1,
  };
  return { drama, chapters: [{ id: host.chapterId(slug, "auto-1"), source: host.source, title: "正片", currentEpisode: 1 }] };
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
      if (/preview|trailer|sample/i.test(m[0])) continue;
      return m[0];
    }
  }
  const video = /<video[^>]+src=["']([^"']+)["']/i.exec(text) || /<source[^>]+src=["']([^"']+)["']/i.exec(text);
  if (video) return absolute(video[1]);
  return "";
}
function resolveMedia(task) {
  let slug = "";
  if (task && task.dramaId) slug = String(task.dramaId).split(":").slice(1).join(":");
  slug = slug.trim().toLowerCase();
  if (!slug) throw new Error(sourceName + "播放任务缺少影片 ID");
  const pageUrl = BASE + "/videos/" + encodeURIComponent(slug);
  const html = fetchHtml("/videos/" + encodeURIComponent(slug));
  const url = findMedia(html);
  if (!url) throw new Error(sourceName + "未找到播放地址（可能被 Cloudflare 拦截或接口加载）");
  registerHost(url);
  return host.finishMedia({ url, referer: pageUrl });
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
