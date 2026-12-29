"use strict";
// 黄果 AI 站源:站点公开 JSON 接口适配。
// 接口路径与封面解密参数源自官方模块 guoapp-modules/huangguoai(GPL-3.0),此处为更新重写。
const sourceName = "黄桃短剧";
const BASES = ["https://aihuangdou.com", "https://huangdougw.com", "https://nku.heghkknp.cc", "https://xmu.heghkknp.cc", "https://tju.heghkknp.cc", "https://zju.sezbfidww.cc", "https://sysu.sezbfidww.cc", "https://xmu.sezbfidww.cc", "https://hit.sezbfidww.cc", "https://zju.amfbqomlyj.cc", "https://hust.amfbqomlyj.cc"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

function api(method, path, body) {
  let lastError = null;
  for (const base of BASES) {
    try { const r = apiOnce(base, method, path, body); BASE = base; return r; }
    catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "请求失败");
}
function apiOnce(BASE, method, path, body) {
  const headers = {
    "User-Agent": UA,
    Accept: "application/json, text/plain, */*",
    "X-HG-Public-JSON": "1",
    Referer: BASE + "/",
  };
  const request = { method, url: BASE + path, headers, timeoutMs: 12000, followRedirects: true };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    request.body = JSON.stringify(body);
  }
  const response = host.fetch(request);
  let reply;
  try { reply = JSON.parse(response.body); } catch (e) {
    throw new Error(sourceName + "接口返回格式无效");
  }
  if (!reply || reply.status !== 1) {
    throw new Error(sourceName + "接口返回失败：" + ((reply && reply.msg) || "未知错误"));
  }
  return reply.data;
}
function str(row, keys) {
  for (const k of keys) {
    const v = row && row[k];
    if (typeof v === "string" && v.trim() !== "") return v.trim();
    if (typeof v === "number") return String(v);
  }
  return "";
}
function absolute(ref) {
  if (!ref) return "";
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
  if (!h || h === "huangguoai.com" || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function toDrama(row, categoryName) {
  if (!row || typeof row !== "object") return null;
  const id = str(row, ["id", "video_id", "videoId", "vid"]);
  const title = str(row, ["title", "name", "video_title"]).replace(/\s+/g, " ").trim();
  if (!id || !title) return null;
  const cover = absolute(str(row, ["cover", "cover_url", "coverUrl", "cover_image", "image", "thumbnail", "poster"]));
  const total = Number(str(row, ["episode_count", "total_episodes", "episodes", "total"])) || 0;
  const finished = str(row, ["is_finished"]).toLowerCase();
  const desc = str(row, ["desc", "description", "intro", "summary"]);
  return {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName,
    categoryName: categoryName || str(row, ["cate_name", "category_name"]),
    cover, coverUrl: cover,
    remark: total ? (finished === "1" || finished === "true" ? "全" + total + "集" : "更新至" + total + "集")
      : (str(row, ["duration"]) ? str(row, ["duration"]) : ""),
    score: str(row, ["score", "rating"]),
    views: str(row, ["views", "view_count", "play_count"]),
    desc, intro: desc, description: desc,
    totalEpisode: total, episodeCount: total,
    releaseStatus: finished === "1" || finished === "true" ? "finished" : "ongoing",
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
  };
}
function parseItems(data, categoryName) {
  const rows = data && Array.isArray(data.items) ? data.items : (Array.isArray(data) ? data : []);
  const items = [], seen = {};
  for (const row of rows) {
    const d = toDrama(row, categoryName);
    if (d && !seen[d.sourceId]) { seen[d.sourceId] = true; items.push(d); }
  }
  return items;
}
function pagesOf(data) {
  return data && data.pagination && Number(data.pagination.pages) || 0;
}

// 分类与网站导航一致:AI短剧/AI漫剧/AI魔改/AI美女/最近上新/热门推荐 + 专题/标签动态解析
const CATEGORIES = [
  { id: "recommend", name: "热播推荐" },
  { id: "latest", name: "最近更新" },
  { id: "ai-duanju", name: "AI短剧" },
  { id: "ai-manju", name: "AI漫剧" },
  { id: "ai-mogai", name: "AI魔改" },
  { id: "ai-meinv", name: "AI美女" },
];
let categoryCache = null;
function categories(force) {
  if (categoryCache && !force) return categoryCache;
  const list = CATEGORIES.slice();
  try {
    for (const path of ["/topics/", "/topics/2/"]) {
      const html = fetchHtml(path);
      const re = /<a[^>]+href=["'](?:https?:\/\/[^"']+)?\/topic\/([a-z0-9-]+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const name = stripTags(m[2]).replace(/\s*\d[\d,]*\s*(部|个)?\s*$/, "").trim();
        const id = "topic-" + m[1];
        if (name && !list.some((c) => c.id === id)) list.push({ id, name });
      }
    }
  } catch (e) { /* 主分类可用 */ }
  try {
    const html = fetchHtml("/tags/");
    const re = /<a[^>]+href=["'](?:https?:\/\/[^"']+)?\/tag\/([a-z0-9-]+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const name = stripTags(m[2]).replace(/\s*\d[\d,]*\s*$/, "").trim();
      const id = "tag-" + m[1];
      if (name && name.length <= 12 && !list.some((c) => c.id === id)) list.push({ id, name });
    }
  } catch (e) { /* 主分类可用 */ }
  categoryCache = list;
  return list;
}
function validCategory(category) {
  return category === "" || /^(ai-duanju|ai-manju|ai-mogai|ai-meinv|latest|recommend|topic-[a-z0-9-]+|tag-[a-z0-9-]+)$/.test(category);
}
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0];
  const name = entry ? entry.name : "";
  let data;
  if (!category) {
    data = api("GET", "/api/videos?sort=hot&page=" + page + "&size=24");
  } else if (category === "latest" || category === "recommend") {
    data = api("GET", "/api/videos/sort/" + (category === "latest" ? "new" : "popular") + "?page=" + page + "&size=24");
  } else if (category.indexOf("topic-") === 0 || category.indexOf("tag-") === 0) {
    // 专题/标签走网页列表解析
    const path = category.indexOf("topic-") === 0
      ? "/topic/" + category.slice(6) + "/" + (page > 1 ? page + "/" : "")
      : "/tag/" + category.slice(4) + "/" + (page > 1 ? page + "/" : "");
    const html = fetchHtml(path);
    const items = parseDramaCards(html, name);
    return { items, hasMore: items.length >= 12 };
  } else {
    const routes = { "ai-duanju": "duanju", "ai-manju": "dongman-sm", "ai-mogai": "videos", "ai-meinv": "zhibo-huifang" };
    data = api("GET", "/api/videos/category/" + (routes[category] || category) + "?sort=hot&page=" + page + "&size=24");
  }
  const items = parseItems(data, name);
  const pages = pagesOf(data);
  return { items, hasMore: pages ? page < pages : items.length >= 24 };
}
function fetchHtml(path) {
  let lastError = null;
  for (const base of BASES) {
    try {
      const response = host.fetchText({
        url: base + path,
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", Referer: base + "/" },
        timeoutMs: 12000, followRedirects: true,
      });
      BASE = base;
      return typeof response === "string" ? response : response.body;
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "请求失败");
}
function stripTags(html) {
  return String(html || "").replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}
function parseDramaCards(html, categoryName) {
  const items = [], seen = {};
  const re = /<a[^>]+href=["'](?:https?:\/\/[^"']+)?\/drama\/(\d+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1], inner = m[2];
    let text = stripTags(inner);
    const altM = /(?:alt|title)=["']([^"']+)["']/i.exec(inner);
    if (altM && altM[1].trim() && !/^\d+$/.test(altM[1].trim())) text = altM[1].trim();
    text = text.replace(/\s*(封面|海报|poster|cover)\s*$/i, "").trim();
    if (seen[id]) {
      const prev = seen[id];
      if (text && !/^\d+$/.test(text) && text.length > (prev.title || "").length) { prev.title = text; prev.name = text; }
      const img2 = /<img[^>]+>/i.exec(inner);
      if (img2 && !prev.cover) {
        const src2 = /(?:data-(?:enc-)?src|src)=["']([^"']+)["']/i.exec(img2[0]);
        if (src2) { prev.cover = absolute(src2[1]); prev.coverUrl = prev.cover; }
      }
      continue;
    }
    const drama = {
      id: host.dramaId(id), source: host.source, sourceId: id,
      title: (text && !/^\d+$/.test(text) ? text : id), name: (text && !/^\d+$/.test(text) ? text : id), channelName: sourceName,
      categoryName: categoryName || "", cover: "", coverUrl: "",
      totalEpisode: 0, episodeCount: 0,
    };
    seen[id] = drama;
    items.push(drama);
  }
  return items;
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const data = api("GET", "/api/search?q=" + encodeURIComponent(q) + "&page=" + page + "&size=20");
  const items = parseItems(data, "");
  const pages = pagesOf(data);
  return { items, hasMore: pages ? page < pages : items.length >= 20 };
}
function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "剧集 ID 为空");
  const data = api("GET", "/api/videos/" + encodeURIComponent(id));
  const drama = toDrama(data, "");
  if (!drama) throw new Error(sourceName + "详情数据无效");
  const rows = data && Array.isArray(data.episodes) ? data.episodes : [];
  const chapters = [];
  for (const row of rows) {
    const ep = Number(str(row, ["ep_num", "episode", "num"]));
    if (!(ep >= 1)) continue;
    chapters.push({
      id: host.chapterId(id, ep > 1 ? "ep-" + ep : "auto-1"),
      source: host.source,
      title: str(row, ["title"]) || ("第" + ep + "集"),
      currentEpisode: ep,
    });
  }
  if (!chapters.length) {
    // 详情接口不返回选集时,从剧集页 HTML 解析集数链接
    try {
      const html = fetchHtml("/drama/" + encodeURIComponent(id) + "/");
      const seen = {};
      const re = new RegExp("/video/" + id + "/(\\d+)/", "g");
      let m;
      while ((m = re.exec(html)) !== null) seen[Number(m[1])] = true;
      const nums = Object.keys(seen).map(Number).sort((a, b) => a - b);
      if (nums.length) {
        const max = nums[nums.length - 1];
        for (let i = 1; i <= max; i++) {
          chapters.push({
            id: host.chapterId(id, i > 1 ? "ep-" + i : "auto-1"),
            source: host.source, title: "第" + i + "集", currentEpisode: i,
          });
        }
      }
    } catch (e) { /* 退回单集 */ }
  }
  if (!chapters.length) {
    const total = drama.totalEpisode || 1;
    for (let i = 1; i <= total; i++) {
      chapters.push({
        id: host.chapterId(id, i > 1 ? "ep-" + i : "auto-1"),
        source: host.source, title: "第" + i + "集", currentEpisode: i,
      });
    }
  }
  chapters.sort((a, b) => a.currentEpisode - b.currentEpisode);
  drama.totalEpisode = chapters.length;
  drama.episodeCount = chapters.length;
  return { drama, chapters };
}
function resolveMedia(task) {
  let id = "", ep = 1;
  if (task && task.dramaId) id = String(task.dramaId).split(":").slice(1).join(":");
  if (task && task.chapter) {
    if (Number(task.chapter.currentEpisode) >= 1) ep = Number(task.chapter.currentEpisode);
    else if (task.chapter.id) {
      const key = String(task.chapter.id).split(":").pop();
      const m = /(\d+)/.exec(key);
      if (m) ep = Number(m[1]);
    }
  }
  if (!id) throw new Error(sourceName + "播放任务缺少剧集 ID");
  const data = api("POST", "/api/videos/" + encodeURIComponent(id) + "/episodes/" + ep + "/playback", {});
  const streams = data && data.streams || {};
  const url = absolute(streams.main || streams.hevc || data && (data.video_url || data.url) || "");
  if (!url) throw new Error(sourceName + "未返回播放地址");
  registerHost(url);
  return host.finishMedia({ url, referer: BASE + "/" });
}
function coverDecrypt() {
  return {
    type: "aes-cbc",
    key: "66356439363564663735333336323730",
    iv: "39376236303339346162633266626531",
    padding: "pkcs7",
  };
}

function rankingPage(boardId, page) {
  const boards = {
    "huangdou-hot": "/rankings/",
    "huangdou-recommend": "/rankings/week/",
  };
  const path = boards[boardId];
  if (!path) throw new Error(sourceName + "未知榜单");
  if (page !== 1) return { items: [], hasMore: false, totalPages: 1 };
  const html = fetchHtml(path);
  const dramas = parseDramaCards(html, "排行榜");
  // 补封面:榜单卡片无封面时用接口详情太慢,留空由宿主占位;标题已解析
  const items = dramas.map((drama, i) => ({ rank: i + 1, drama }));
  if (!items.length) throw new Error(sourceName + "榜单暂无数据");
  return { items, hasMore: false, totalPages: 1 };
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia, coverDecrypt, rankingPage };
