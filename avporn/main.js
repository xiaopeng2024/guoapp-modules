"use strict";
// AVPORN (avporn.co) 站源:HTML 解析。日本AV/国产AV小分类全提取+短视频/短剧/专题/合集,备用域名自动切换。
const sourceName = "AVPORN";
const BASES = ["https://avporn.co", "https://avptop01.com", "https://ab.avptop08.com", "https://avptop19.com"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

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
  if (!h || h.indexOf("avporn.") >= 0 || h.indexOf("avptop") >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /href=["']\/(videos|short-drama|topics|collection)\/([A-Za-z0-9][A-Za-z0-9_-]*)(?:\/ep-\d+)?\/?["']/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1] + "-" + m[2];
    if (seen[id]) continue;
    const windowHtml = html.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const src = /(?:data-src|src)=["']([^"']+)["']/i.exec(img[0]);
      cover = src && src[1].indexOf("blob:") !== 0 ? absolute(src[1]) : "";
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? decode(a[1]).trim() : "";
    }
    if (!title) {
      const h = /<h3[^>]*>([\s\S]*?)<\/h3>/i.exec(windowHtml);
      title = h ? stripTags(h[1]) : id;
    }
    const ep = /全(\d+)集/.exec(windowHtml);
    const total = ep ? Number(ep[1]) : 1;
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
function apiGet(path, referer) {
  const response = host.fetch({
    method: "GET", url: BASE + path,
    headers: { "User-Agent": UA, Accept: "application/json", Referer: referer || BASE + "/" },
    timeoutMs: 20000,
  });
  return JSON.parse(response.body);
}

function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  if (entry.cat) {
    const reply = apiGet("/api/v1/video/list?page=" + page + "&category=" + entry.cat, BASE + entry.path);
    const rows = (reply.data && reply.data.videos && reply.data.videos.items) || [];
    const items = rows.map((row) => {
      const id = "videos-" + row.id;
      const cover = row.coverUrl || row.cover || "";
      return {
        id: host.dramaId(id), source: host.source, sourceId: id,
        title: row.title || id, name: row.title || id, channelName: sourceName,
        categoryName: entry.name, cover, coverUrl: cover, totalEpisode: 1, episodeCount: 1,
      };
    });
    return { items, hasMore: items.length >= 14 };
  }
  const path = entry.path + (page > 1 ? "?page=" + page : "");
  const items = parseCards(fetchHtml(path), entry.name);
  return { items, hasMore: items.length >= 8 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = "/search?q=" + encodeURIComponent(q) + "&tab=video" + (page > 1 ? "&page=" + page : "");
  const items = parseCards(fetchHtml(path), "");
  return { items, hasMore: items.length >= 8 };
}
function detailPath(id, ep) {
  const parts = id.split("-");
  const kind = parts[0], rest = parts.slice(1).join("-");
  if (kind === "short") return "/short-drama/" + rest.replace(/^drama-/, "") + "/ep-" + ep + "/";
  return "/" + kind + "/" + rest + "/";
}

function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml(detailPath(id, 1));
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
  const chapterKey = task && task.chapter && task.chapter.id
    ? String(task.chapter.id).split(":").slice(2).join(":") : "";
  const epMatch = /^ep-(\d+)$/.exec(chapterKey);
  const playPath = detailPath(id, epMatch ? Number(epMatch[1]) : 1);
  if (id.indexOf("videos-") === 0) {
    const num = id.slice(7);
    const reply = apiGet("/api/v1/video/" + num, BASE + playPath);
    const detail = reply.data && reply.data.detail;
    let url = detail && (detail.sourceUrl || detail.videoUrl || detail.playUrl);
    if (url && url.charAt(0) === "/") url = BASE + url;
    if (url) {
      registerHost(url);
      return host.finishMedia({ url, referer: BASE + playPath });
    }
  }
  const html = fetchHtml(playPath);
  let url = findMedia(html);
  if (!url) {
    const iframe = /<iframe[^>]+src=["']([^"']+)["']/i.exec(html);
    if (iframe) {
      const iframeUrl = absolute(decode(iframe[1]));
      registerHost(iframeUrl);
      url = findMedia(fetchHtml(iframeUrl));
    }
  }
  if (!url) throw new Error(sourceName + "未找到播放地址");
  registerHost(url);
  return host.finishMedia({ url, referer: BASE + playPath });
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
