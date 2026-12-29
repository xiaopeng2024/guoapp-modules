"use strict";
// TinyAV (tinyavideo.com, Drupal) 站源:HTML 解析。分类对齐网站导航。
const sourceName = "TinyAV";
const BASES = ["https://tinyavideo.com"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "asian-new", name: "國產AV-最近更新", path: "/asian/new" },
  { id: "asian-monthly", name: "國產AV-本月熱門", path: "/asian/monthly-hot" },
  { id: "ai-new", name: "黃果短劇-最近更新", path: "/ai/new" },
  { id: "ai-monthly", name: "黃果短劇-本月熱門", path: "/ai/monthly-hot" },
  { id: "chinese-subtitles-new", name: "中文字幕-最近更新", path: "/chinese-subtitles" },
  { id: "chinese-subtitles-monthly", name: "中文字幕-本月熱門", path: "/chinese-subtitles?sort_by=monthcount" },
  { id: "japanese-new", name: "日本AV-最近更新", path: "/japanese/new" },
  { id: "japanese-monthly", name: "日本AV-本月熱門", path: "/japanese/monthly-hot" },
  { id: "uncensored-leak-new", name: "JAV無碼-最近更新", path: "/uncensored-leak/new" },
  { id: "uncensored-leak-monthly", name: "JAV無碼-本月熱門", path: "/uncensored-leak/monthly-hot" },
  { id: "fc2-new", name: "FC2素人-最近更新", path: "/fc2/new" },
  { id: "fc2-monthly", name: "FC2素人-本月熱門", path: "/fc2/monthly-hot" },
  { id: "hentai-new", name: "裏番-最近更新", path: "/hentai/new" },
  { id: "hentai-monthly", name: "裏番-本月熱門", path: "/hentai/monthly-hot" },
  { id: "western-new", name: "歐美-最近更新", path: "/western/new" },
  { id: "western-monthly", name: "歐美-本月熱門", path: "/western/monthly-hot" },
  { id: "korean-new", name: "韓國-最近更新", path: "/korean/new" },
  { id: "korean-monthly", name: "韓國-本月熱門", path: "/korean/monthly-hot" },
];

function fetchHtml(path) {
  let lastError = null;
  for (const base of BASES) {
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
  if (!h || h.indexOf("tinyavideo.") >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /<a href=["']\/video\/([A-Za-z0-9][A-Za-z0-9_-]*)["'][^>]*>\s*<img[^>]+src=["']([^"']+)["'][^>]*alt=["']([^"']*)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1];
    if (seen[id]) continue;
    const cover = absolute(m[2]);
    const title = decode(m[3]).trim() || id;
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

function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  const path = entry.path + (page > 1 ? (entry.path.indexOf("?") >= 0 ? "&" : "?") + "page=" + (page - 1) : "");
  const items = parseCards(fetchHtml(path), entry.name);
  return { items, hasMore: items.length >= 12 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = "/search?fulltext=" + encodeURIComponent(q) + (page > 1 ? "&page=" + (page - 1) : "");
  const items = parseCards(fetchHtml(path), "");
  return { items, hasMore: items.length >= 12 };
}
function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/video/" + encodeURIComponent(id));
  let title = id;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || /<title>([^<]+)<\/title>/i.exec(html);
  if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;
  let cover = "";
  const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (og) cover = absolute(og[1]);
  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();
  let chapters = [{ id: host.chapterId(id, "auto-1"), source: host.source, title: "HD", currentEpisode: 1 }];
  const epCount = (html.match(/class="m3u8-block"/g) || []).length;
  if (epCount > 1) {
    chapters = [];
    for (let i = 1; i <= epCount; i++) {
      chapters.push({ id: host.chapterId(id, "ep-" + i), source: host.source, title: "第" + i + "集", currentEpisode: i });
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
function resolveMedia(task) {
  let id = "";
  if (task && task.dramaId) id = String(task.dramaId).split(":").slice(1).join(":");
  id = id.trim();
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");
  const playPath = "/video/" + id;
  const html = fetchHtml(playPath);
  let url = findMedia(html);
  const chapterKey = task && task.chapter && task.chapter.id
    ? String(task.chapter.id).split(":").slice(2).join(":") : "";
  const epMatch = /^ep-(\d+)$/.exec(chapterKey);
  if (epMatch) {
    const text = decode(html).replace(/\\\//g, "/");
    const urls = text.match(/https?:\/\/[^\s"'<>]+\.m3u8(?:\?[^\s"'<>]*)?/gi) || [];
    const unique = urls.filter((u, i) => urls.indexOf(u) === i);
    if (unique[Number(epMatch[1]) - 1]) url = unique[Number(epMatch[1]) - 1];
  }
  if (!url) {
    const iframe = /<iframe[^>]+src=["']([^"']+)["']/i.exec(html);
    if (iframe) {
      const frameUrl = absolute(iframe[1]);
      registerHost(frameUrl);
      const frameHtml = fetchHtml(frameUrl.replace(/^https?:\/\/[^/]+/, ""));
      url = findMedia(frameHtml);
      if (url) {
        registerHost(url);
        return host.finishMedia({ url, referer: frameUrl });
      }
    }
  }
  if (!url) throw new Error(sourceName + "未找到播放地址");
  registerHost(url);
  return host.finishMedia({ url, referer: BASE + playPath });
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
