"use strict";
// 91三级片 (91sanji.com) 站源:HTML 解析。大分类对齐网站,小分类接后面平铺,备用域名自动切换。
const sourceName = "91三级片";
const BASES = ["https://91sanji.com", "https://91sjp.com"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 大分类在前,小分类接后面平铺(名称与网站一致,不带前缀)
const CATEGORIES = [
  { id: "category", name: "三级片电影", route: "category", path: "/category/" },
  { id: "ai", name: "AI成人电影", route: "ai", path: "/ai/" },
  { id: "chinese", name: "国产三级片", route: "chinese-sex-movies", path: "/category/chinese-sex-movies/" },
  { id: "hong-kong", name: "香港三级片", route: "hong-kong-sex-movies", path: "/category/hong-kong-sex-movies/" },
  { id: "japanese", name: "日本三级片", route: "japanese-sex-movies", path: "/category/japanese-sex-movies/" },
  { id: "korean", name: "韩国三级片", route: "korean-sex-movies", path: "/category/korean-sex-movies/" },
  { id: "western", name: "欧美三级片", route: "western-sex-movies", path: "/category/western-sex-movies/" },
  { id: "southeast-asian", name: "东南亚三级片", route: "southeast-asian-sex-movies", path: "/category/southeast-asian-sex-movies/" },
  { id: "ai-drama", name: "AI成人短剧", route: "drama", path: "/ai/drama/" },
  { id: "ai-comic", name: "AI漫剧", route: "comic", path: "/ai/comic/" },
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
  if (!h || h === "91sanji.com" || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}


function api(method, path, body) {
  let lastError = null;
  for (const base of BASES) {
    try {
      const headers = { "User-Agent": UA, Accept: "application/json, text/plain, */*",
        "X-HG-Public-JSON": "1", Referer: base + "/" };
      const request = { method, url: base + path, headers, timeoutMs: 20000, followRedirects: true };
      if (body !== undefined) { headers["Content-Type"] = "application/json"; request.body = JSON.stringify(body); }
      const response = host.fetch(request);
      const reply = JSON.parse(response.body);
      if (!reply || reply.status !== 1) throw new Error(sourceName + "接口返回失败：" + ((reply && reply.msg) || "未知错误"));
      BASE = base;
      return reply.data;
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "请求失败");
}
function apiDrama(row, categoryName) {
  if (!row || typeof row !== "object") return null;
  const id = String(row.id || "");
  const title = String(row.title || row.name || "").trim();
  if (!id || !title) return null;
  const cover = absolute(row.cover || row.cover_url || "");
  const total = Number(row.episode_count || row.total_episodes || 0) || 0;
  return {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName, categoryName: categoryName || "",
    cover, coverUrl: cover,
    remark: total > 1 ? total + "集" : "",
    score: row.score ? String(row.score) : "",
    desc: String(row.description || row.desc || ""), intro: String(row.description || row.desc || ""),
    totalEpisode: total, episodeCount: total,
  };
}
function apiItems(data, categoryName) {
  const rows = data && Array.isArray(data.items) ? data.items : [];
  const items = [], seen = {};
  for (const row of rows) {
    const d = apiDrama(row, categoryName);
    if (d && !seen[d.sourceId]) { seen[d.sourceId] = true; items.push(d); }
  }
  const pages = data && data.pagination && Number(data.pagination.pages) || 0;
  return { items, pages };
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /<a[^>]+href=["'](?:https?:\/\/[^"']+)?\/video\/(\d+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1], inner = m[2];
    const img = /<img[^>]+>/i.exec(inner);
    let cover = "", alt = "";
    if (img) {
      const ds = /data-src=["']([^"']+)["']/i.exec(img[0]);
      const src = /src=["']([^"']+)["']/i.exec(img[0]);
      const raw = (ds && ds[1]) || (src && src[1]) || "";
      if (raw && raw.indexOf("blob:") !== 0) cover = absolute(raw);
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      alt = a ? decode(a[1]).trim().replace(/封面$/, "") : "";
    }
    const text = stripTags(inner).replace(/^(全集|\d+集)\s*/, "").trim();
    if (seen[id]) {
      const prev = seen[id];
      if ((!prev.title || prev.title === id) && (alt || text)) { prev.title = alt || text; prev.name = prev.title; }
      if (!prev.cover && cover) { prev.cover = cover; prev.coverUrl = cover; }
      continue;
    }
    const title = alt || text || id;
    const drama = {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "", cover, coverUrl: cover,
      totalEpisode: 0, episodeCount: 0,
    };
    seen[id] = drama;
    items.push(drama);
  }
  return items;
}
function listPage(path, page, categoryName) {
  const url = page > 1 ? path + "page/" + page + "/" : path;
  const html = fetchHtml(url);
  const items = parseCards(html, categoryName);
  const hasMore = items.length >= 10;
  return { items, hasMore };
}

function categories() {
  return CATEGORIES.map((c) => ({ id: c.id, name: c.name }));
}
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  if (["category", "ai", "ai-drama", "ai-comic"].indexOf(entry.id) >= 0) {
    // 聚合大分类接口无数据,走网页列表 ?page= 分页
    const pagePath = page > 1
      ? entry.path + ((entry.id === "ai-drama" || entry.id === "ai-comic") ? page + "/" : "page/" + page + "/")
      : entry.path;
    const html = fetchHtml(pagePath);
    const items = parseCards(html, entry.name);
    return { items, hasMore: items.length >= 20 };
  }
  const data = api("GET", "/api/videos/category/" + entry.route + "?sort=hot&page=" + page + "&size=20");
  const result = apiItems(data, entry.name);
  return { items: result.items, hasMore: result.pages ? page < result.pages : result.items.length >= 20 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const data = api("GET", "/api/search?q=" + encodeURIComponent(q) + "&page=" + page + "&size=20");
  const result = apiItems(data, "");
  return { items: result.items, hasMore: result.pages ? page < result.pages : result.items.length >= 20 };
}
function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/video/" + encodeURIComponent(id) + "/");
  let title = id;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (h1) title = stripTags(h1[1]) || id;
  let cover = "";
  const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (og) cover = absolute(og[1]);
  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();
  const eps = {};
  const re = new RegExp("/video/" + id + "/episode/(\\d+)/", "g");
  let m;
  while ((m = re.exec(html)) !== null) eps[Number(m[1])] = true;
  const nums = Object.keys(eps).map(Number).sort((a, b) => a - b);
  const chapters = [];
  if (nums.length) {
    const max = nums[nums.length - 1];
    for (let i = 1; i <= max; i++) {
      chapters.push({
        id: host.chapterId(id, i > 1 ? "ep-" + i : "auto-1"),
        source: host.source, title: "第" + i + "集", currentEpisode: i,
      });
    }
  } else {
    chapters.push({ id: host.chapterId(id, "auto-1"), source: host.source, title: "正片", currentEpisode: 1 });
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
      if (/preview|trailer|sample/i.test(m[0])) continue;
      return m[0];
    }
  }
  const video = /<video[^>]+src=["']([^"']+)["']/i.exec(text) || /<source[^>]+src=["']([^"']+)["']/i.exec(text);
  if (video && video[1].indexOf("blob:") !== 0) return absolute(video[1]);
  return "";
}
function resolveMedia(task) {
  let id = "", ep = 1;
  if (task && task.dramaId) id = String(task.dramaId).split(":").slice(1).join(":");
  id = id.trim();
  if (task && task.chapter && Number(task.chapter.currentEpisode) >= 1) ep = Number(task.chapter.currentEpisode);
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");
  // 多集:分集页的初始数据里是该集自己的视频 id
  let playId = id;
  if (ep > 1) {
    try {
      const epHtml = fetchHtml("/video/" + id + "/episode/" + ep + "/");
      const m = /"id"\s*:\s*"?(\d+)"?/.exec(epHtml.split("videoInitialData")[1] || "");
      if (m) playId = m[1];
    } catch (e) { /* 用原 id */ }
  }
  // 同系站点公开接口:POST playback
  try {
    const response = host.fetch({
      method: "POST",
      url: BASE + "/api/videos/" + encodeURIComponent(playId) + "/playback",
      headers: {
        "User-Agent": UA, Accept: "application/json, text/plain, */*",
        "X-HG-Public-JSON": "1", "Content-Type": "application/json",
        Referer: BASE + "/video/" + id + "/",
      },
      body: "{}", timeoutMs: 20000, followRedirects: true,
    });
    const reply = JSON.parse(response.body);
    const data = reply && reply.data || {};
    const streams = data.streams || {};
    const url = streams.main || streams.hevc || data.video_url || data.url || "";
    if (url) {
      registerHost(url);
      return host.finishMedia({ url: absolute(url), referer: BASE + "/video/" + id + "/" });
    }
  } catch (e) { /* 继续 HTML 解析 */ }
  const paths = ep > 1
    ? ["/video/" + id + "/episode/" + ep + "/"]
    : ["/video/" + id + "/", "/video/" + id + "/episode/1/"];
  let lastError = null;
  for (const path of paths) {
    try {
      const html = fetchHtml(path);
      const url = findMedia(html);
      if (url) {
        registerHost(url);
        return host.finishMedia({ url, referer: BASE + path });
      }
      lastError = new Error(sourceName + "未找到播放地址（可能接口加载）");
    } catch (e) { lastError = e; }
  }
  throw lastError;
}
function rankingPage(boardId, page) {
  const boards = { "sanji-videos": "/ranking/videos/", "sanji-ai": "/ranking/ai/" };
  const path = boards[boardId];
  if (!path) throw new Error(sourceName + "未知榜单");
  if (page !== 1) return { items: [], hasMore: false, totalPages: 1 };
  const html = fetchHtml(path);
  const dramas = parseCards(html, "热门榜单");
  const items = dramas.map((drama, i) => ({ rank: i + 1, drama }));
  if (!items.length) throw new Error(sourceName + "榜单暂无数据");
  return { items, hasMore: false, totalPages: 1 };
}

function coverDecrypt() {
  return {
    type: "aes-cbc",
    key: "66356439363564663735333336323730",
    iv: "39376236303339346162633266626531",
    padding: "pkcs7",
  };
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia, rankingPage, coverDecrypt };
