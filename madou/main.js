"use strict";
// 麻豆视频 (madou.io, MacCMS) 站源:HTML 解析。大分类对齐网站导航,备用域名自动切换。
const sourceName = "麻豆视频";
const BASES = ["https://madou.io", "https://www.madou.app", "https://www.madou.biz", "https://www.madou.cam"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "25", name: "91视频" }, { id: "1", name: "麻豆视频" }, { id: "9", name: "成人头条" },
  { id: "4", name: "蜜桃传媒" }, { id: "5", name: "皇家华人" }, { id: "6", name: "星空传媒" },
  { id: "7", name: "精东影业" }, { id: "8", name: "海角社区" }, { id: "2", name: "91制片厂" },
  { id: "10", name: "乌鸦传媒" }, { id: "11", name: "兔子先生" }, { id: "21", name: "杏吧原创" },
  { id: "22", name: "玩偶姐姐" }, { id: "23", name: "mini传媒" }, { id: "3", name: "天美传媒" },
  { id: "24", name: "大象传媒" }, { id: "29", name: "萝莉社" }, { id: "26", name: "PsychoPorn" },
  { id: "27", name: "糖心Vlog" }, { id: "30", name: "性视界" },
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
  if (!h || h.indexOf("madou.") >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  // 卡片:<li><p class="img"><img alt=标题><a href=play></a></p><p>标题</p>...</li>
  const re = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const block = m[1];
    const link = /\/vod\/(?:play|detail)\/id\/(\d+)/.exec(block);
    if (!link) continue;
    const id = link[1];
    if (seen[id]) continue;
    const img = /<img[^>]+>/i.exec(block);
    let cover = "", alt = "";
    if (img) {
      const ds = /data-src=["']([^"']+)["']/i.exec(img[0]);
      const src = /src=["']([^"']+)["']/i.exec(img[0]);
      cover = absolute((ds && ds[1]) || (src && src[1]) || "");
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      alt = a ? decode(a[1]).trim() : "";
    }
    const ps = block.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) || [];
    let title = alt;
    for (const pHtml of ps) {
      const t = stripTags(pHtml);
      if (t && !/^\d{2}-\d{2}/.test(t) && t.indexOf("观看") < 0) { title = t; break; }
    }
    if (!title) title = id;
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
  const path = "/index.php/vod/type/id/" + entry.id + (page > 1 ? "/page/" + page : "") + ".html";
  const items = parseCards(fetchHtml(path), entry.name);
  return { items, hasMore: items.length >= 10 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = page > 1
    ? "/index.php/vod/search/page/" + page + "/wd/" + encodeURIComponent(q) + ".html"
    : "/index.php/vod/search/wd/" + encodeURIComponent(q) + ".html";
  const items = parseCards(fetchHtml(path), "");
  return { items, hasMore: items.length >= 10 };
}
function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/index.php/vod/detail/id/" + encodeURIComponent(id) + ".html");
  let title = id;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || /<title>([^<]+)<\/title>/i.exec(html);
  if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;
  let cover = "";
  const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (og) cover = absolute(og[1]);
  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();
  const chapters = [{ id: host.chapterId(id, "auto-1"), source: host.source, title: "HD", currentEpisode: 1 }];
  const drama = {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, desc, intro: desc, description: desc,
    totalEpisode: 1, episodeCount: 1,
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
  const playPath = "/index.php/vod/play/id/" + id + "/sid/1/nid/1.html";
  const html = fetchHtml(playPath);
  let url = findMedia(html);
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
