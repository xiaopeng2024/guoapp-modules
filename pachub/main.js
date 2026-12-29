"use strict";
// PACHUB (pachub.net) 站源:HTML 解析。国产21类+AI,默认最新发布。
const sourceName = "PACHUB";
const BASES = ["https://pachub.net"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "av0", name: "国产全部", path: "/av" },
  { id: "av1", name: "91视频", path: "/av/category/91视频" },
  { id: "av2", name: "mini传媒", path: "/av/category/mini传媒" },
  { id: "av3", name: "成人头条", path: "/av/category/成人头条" },
  { id: "av4", name: "麻豆视频", path: "/av/category/麻豆视频" },
  { id: "av5", name: "海角社区", path: "/av/category/海角社区" },
  { id: "av6", name: "乌鸦传媒", path: "/av/category/乌鸦传媒" },
  { id: "av7", name: "糖心Vlog", path: "/av/category/糖心vlog" },
  { id: "av8", name: "大象传媒", path: "/av/category/大象传媒" },
  { id: "av9", name: "星空传媒", path: "/av/category/星空传媒" },
  { id: "av10", name: "精东影业", path: "/av/category/精东影业" },
  { id: "av11", name: "蜜桃传媒", path: "/av/category/蜜桃传媒" },
  { id: "av12", name: "天美传媒", path: "/av/category/天美传媒" },
  { id: "av13", name: "91制片厂", path: "/av/category/91制片厂" },
  { id: "av14", name: "杏吧原创", path: "/av/category/杏吧原创" },
  { id: "av15", name: "萝莉社", path: "/av/category/萝莉社" },
  { id: "av16", name: "性视界", path: "/av/category/性视界" },
  { id: "av17", name: "皇家华人", path: "/av/category/皇家华人" },
  { id: "av18", name: "兔子先生", path: "/av/category/兔子先生" },
  { id: "av19", name: "PsychoPorn", path: "/av/category/psychoporn" },
  { id: "av20", name: "玩偶姐姐", path: "/av/category/玩偶姐姐" },
  { id: "ai", name: "AI", path: "/ai" },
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
  if (!h || h.indexOf("pachub.") >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /href=["']\/(av|ai)\/(\d+)["']/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1] + "-" + m[2];
    if (seen[id]) continue;
    const windowHtml = html.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const src = /src=["']([^"']+)["']/i.exec(img[0]);
      cover = absolute(src ? src[1] : "");
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? decode(a[1]).trim() : "";
    }
    if (!title) title = id;
    const ep = /共(\d+)集|更新至(\d+)集/.exec(windowHtml);
    const total = ep ? Number(ep[1] || ep[2]) : 1;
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

function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  let path;
  if (entry.id === "ai") path = "/api/ai?page=" + page + "&page_size=24";
  else if (entry.id === "av0") path = "/api/videos?page=" + page + "&page_size=24";
  else path = "/api/videos?page=" + page + "&page_size=24&category=" + encodeURIComponent(entry.name.toLowerCase());
  const response = host.fetch({
    method: "GET", url: BASE + path,
    headers: { "User-Agent": UA, Accept: "application/json", Referer: BASE + entry.path },
    timeoutMs: 20000,
  });
  const reply = JSON.parse(response.body);
  const rows = reply.items || reply.data || [];
  const kind = entry.id === "ai" ? "ai" : "av";
  const items = rows.map((row) => {
    const rawId = kind === "ai" && row.sourceId ? String(row.sourceId).replace(/-ep-\d+$/, "") : String(row.id);
    const id = kind + "-" + rawId;
    const cover = row.coverUrl || row.cover || "";
    return {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title: row.title || id, name: row.title || id, channelName: sourceName,
      categoryName: entry.name, cover, coverUrl: cover,
      totalEpisode: row.episodeCount || row.totalEpisodes || 1,
      episodeCount: row.episodeCount || row.totalEpisodes || 1,
    };
  });
  return { items, hasMore: items.length >= 24 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  if (page > 1) return { items: [], hasMore: false };
  const path = "/search?q=" + encodeURIComponent(q);
  const items = parseCards(fetchHtml(path), "");
  return { items, hasMore: false };
}
function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/" + id.replace("-", "/"));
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
  const epLinks = html.match(/-ep-(\d+)/g) || [];
  if (epLinks.length) {
    const maxEp = Math.max.apply(null, epLinks.map((x) => Number(x.replace("-ep-", ""))));
    chapters = [];
    for (let i = 1; i <= maxEp; i++) {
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
  const parts = id.split("-");
  const kind = parts[0], num = parts[1];
  const chapterKey = task && task.chapter && task.chapter.id
    ? String(task.chapter.id).split(":").slice(2).join(":") : "";
  const epMatch = /^ep-(\d+)$/.exec(chapterKey);
  const ep = epMatch ? Number(epMatch[1]) : 1;
  let streamPath = "/api/" + kind + "/" + num + "/stream";
  try {
    const page = fetchHtml("/" + kind + "/" + num + (ep > 1 ? "-ep-" + ep : ""));
    const ep2 = /apiEndpoint&quot;:\[0,&quot;([^&]+)&quot;\]/.exec(page) || /"apiEndpoint":\[0,"([^"]+)"\]/.exec(page);
    if (ep2) streamPath = ep2[1];
  } catch (e) { /* 用默认路径 */ }
  const response = host.fetch({
    method: "POST", url: BASE + streamPath,
    headers: { "User-Agent": UA, Accept: "application/json", "Content-Type": "application/json", Origin: BASE, Referer: BASE + "/" + kind + "/" + num },
    body: "{}", timeoutMs: 20000, anyStatus: true,
  });
  const body = String(response.body || "");
  let url = findMedia(body);
  if (!url && /^https?:\/\//.test(body.trim())) url = body.trim();
  if (!url) {
    try {
      const reply = JSON.parse(body);
      url = reply.m3u8Url || reply.url || reply.src || (reply.data && (reply.data.m3u8Url || reply.data.url || reply.data.src)) || "";
    } catch (e) { /* 非 JSON */ }
  }
  if (!url && body.indexOf("#EXTM3U") >= 0) {
    return host.finishMedia({ url: BASE + streamPath, referer: BASE + "/" + kind + "/" + num, playlist: body });
  }
  if (url && url.charAt(0) === "/") url = BASE + url;
  if (!url) throw new Error(sourceName + "播放接口返回失败");
  registerHost(url);
  return host.finishMedia({ url, referer: BASE + "/" + kind + "/" + num });
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
