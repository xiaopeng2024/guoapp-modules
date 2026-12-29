"use strict";
// 西瓜短剧 (xiguaai.net) 站源:公开 JSON API。
// 接口路径与封面解密参数源自官方模块 guoapp-modules/huangguoai(GPL-3.0),此处为更新重写。
const sourceName = "黄果 AI";
const BASE = "https://xiguaai.net";
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

function api(method, path, body) {
  const headers = {
    "User-Agent": UA,
    Accept: "application/json, text/plain, */*",
    "X-HG-Public-JSON": "1",
    Referer: BASE + "/",
  };
  const request = { method, url: BASE + path, headers, timeoutMs: 20000, followRedirects: true };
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
  const title = str(row, ["title", "name", "video_title"]);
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
    remark: total ? (finished === "1" || finished === "true" ? "全" + total + "集" : "更新至" + total + "集") : "",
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

// 分类与网站导航一致:黄果原创 / AI短剧 / AI漫剧 / 最近上新 / 热门推荐
const CATEGORIES = [
  { id: "recommend", name: "精选推荐" },
  { id: "newest", name: "最近上新" },
  { id: "updates", name: "剧集更新" },
  { id: "ranks", name: "排行榜" },
  { id: "ai-xiguayuanchuang", name: "西瓜原创" },
  { id: "ai-duanju", name: "AI成人短剧" },
  { id: "ai-manju", name: "AI成人漫剧" },
  { id: "ai-mogai", name: "AI魔改" },
];
function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0];
  const name = entry ? entry.name : "";
  let data;
  if (!category) {
    data = api("GET", "/api/videos?sort=hot&page=" + page + "&size=24");
  } else if (category === "recommend" || category === "newest" || category === "updates" || category === "ranks") {
    const route = category === "recommend" ? "popular" : category === "newest" ? "new" : category === "updates" ? "watchings" : "xiaolan";
    data = api("GET", "/api/videos/sort/" + route + "?page=" + page + "&size=24");
  } else {
    data = api("GET", "/api/videos/category/" + encodeURIComponent(category) + "?sort=hot&page=" + page + "&size=24");
  }
  const items = parseItems(data, name);
  const pages = pagesOf(data);
  return { items, hasMore: pages ? page < pages : items.length >= 24 };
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
  const boards = { "huangguo-hot": "hot", "huangguo-recommend": "recommend", "huangguo-potential": "potential" };
  const path = boards[boardId];
  if (!path) throw new Error(sourceName + "未知榜单");
  if (page !== 1) return { items: [], hasMore: false, totalPages: 1 };
  const data = api("GET", "/api/ranks/" + path);
  const rows = data && Array.isArray(data.items) ? data.items : [];
  const items = [];
  rows.forEach((row, i) => {
    const drama = toDrama(Object.assign({}, row, { id: row.video_id || row.id }), "");
    if (drama) items.push({ rank: Number(row.rank) || i + 1, drama });
  });
  return { items, hasMore: false, totalPages: 1 };
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia, coverDecrypt, rankingPage };
