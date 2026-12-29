"use strict";
// 麻豆传媒站源:MacCMS 网页解析型。域名/路径前缀轮换时改 BASE 与 manifest.hosts。
const sourceName = "麻豆传媒";
const BASE = "https://madaoavmodv029.xyz/m32c6/";
const CATEGORIES = [
  { id: "guochanchuanmei", name: "国产传媒" },
  { id: "ribenyouma", name: "日本AV" },
  { id: "zhongwenzimu", name: "中文字幕" },
  { id: "ribenwuma", name: "无码视频" },
];

function fetchHtml(url) {
  const r = host.fetchText({
    url, method: "GET",
    headers: { referer: BASE },
    timeoutMs: 20000,
  });
  const body = typeof r === "string" ? r : (r && r.body) || "";
  if (!body) throw new Error(sourceName + "页面为空: " + url);
  return body;
}

function unescapeHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCharCode(parseInt(n, 16)));
}
function stripTags(s) {
  return unescapeHtml(String(s || "").replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ").trim();
}
function absolute(ref, base) {
  if (!ref) return "";
  ref = unescapeHtml(ref).trim();
  if (ref.indexOf("//") === 0) ref = "https:" + ref;
  if (/^https?:\/\//i.test(ref)) {
    // 主站地址可能缺 /m32c6 前缀(封面 /upload/... 实测 404,补前缀才通)
    return ref.replace(/^(https?:\/\/madaoavmodv029\.xyz)(\/(?!m32c6\/))/i, "$1/m32c6$2");
  }
  if (ref.charAt(0) === "/") {
    if (ref.indexOf("/m32c6/") !== 0) ref = "/m32c6" + ref;
    return "https://madaoavmodv029.xyz" + ref;
  }
  try { return host.resolveUrl(base || BASE, ref); } catch (e) { /* fallthrough */ }
  return BASE + ref.replace(/^\.\//, "");
}
function hostnameOf(url) {
  const m = /^https?:\/\/([^\/:?#]+)/i.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}
// 播放器 iframe / 视频 CDN 域名不固定:发现后注册为动态域名(上限 8,保留最近的)
function registerHost(url) {
  const h = hostnameOf(url);
  if (!h || h === "madaoavmodv029.xyz" || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 注册失败时后续请求会报错,不在此吞掉播放错误 */ }
}

function toDrama(slug, title, cover, remark, score, categoryName) {
  return {
    id: host.dramaId(slug), source: host.source, sourceId: slug,
    title, name: title, channelName: sourceName,
    categoryName: categoryName || "", cover: cover || "", coverUrl: cover || "",
    remark: remark || "", score: score || "",
    year: "", actors: "", area: "", tags: [], totalEpisode: 1, episodeCount: 1,
  };
}

// 列表卡片:article > a[href=vodplay/<slug>] > img[alt=标题],其后时长与「x.x分」评分
function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /href\s*=\s*["'][^"']*?vodplay\/([A-Za-z0-9_-]+)\/?["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const slug = m[1];
    if (seen[slug]) continue;
    seen[slug] = true;
    let end = m.index + 4000;
    const nextRe = /vodplay\/([A-Za-z0-9_-]+)/gi;
    nextRe.lastIndex = m.index + 10;
    let nm;
    while ((nm = nextRe.exec(html)) !== null) {
      if (nm[1] !== slug) { end = nm.index; break; }
    }
    const win = html.slice(m.index, end);
    const img = /<img[^>]+>/i.exec(win);
    let cover = "", title = "";
    if (img) {
      const tag = img[0];
      const src = /(?:data-src|data-original|src)\s*=\s*["']([^"']+)["']/i.exec(tag);
      const alt = /alt\s*=\s*["']([^"']*)["']/i.exec(tag);
      if (src) cover = absolute(src[1]);
      if (alt) title = unescapeHtml(alt[1]).trim();
    }
    if (!title) {
      const t = /title\s*=\s*["']([^"']+)["']/i.exec(win);
      if (t) title = unescapeHtml(t[1]).trim();
    }
    if (!title) {
      const h = /<h3[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i.exec(win);
      if (h) title = stripTags(h[1]);
    }
    if (!title) continue;
    const winText = stripTags(win);
    const scoreM = /评分\s*([\d.]+)/.exec(winText) || /([\d.]+)\s*分/.exec(winText);
    const durM = /影片時長\s*([0-9:]+|\d+\s*分钟)/.exec(win)
      || />\s*(\d{1,2}:\d{2}(?::\d{2})?|\d+\s*分钟)\s*</.exec(win)
      || /\b(\d{1,2}:\d{2}(?::\d{2})?)\b/.exec(winText);
    items.push(toDrama(slug, title, cover,
      durM ? durM[1].replace(/\s+/g, "") : "",
      scoreM ? scoreM[1] : "", categoryName));
  }
  return items;
}

function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const cat = validCategory(category) && category ? category : CATEGORIES[0].id;
  const name = (CATEGORIES.filter((c) => c.id === cat)[0] || {}).name || "";
  const path = page > 1 ? "vodtype/" + cat + "-" + page + "/" : "vodtype/" + cat + "/";
  const html = fetchHtml(BASE + path);
  const items = parseCards(html, name);
  const hasMore = html.indexOf("vodtype/" + cat + "-" + (page + 1)) >= 0 || items.length >= 36;
  return { items, hasMore };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const enc = encodeURIComponent(q);
  const path = page > 1
    ? "vodsearch/page/" + page + "/wd/" + enc + "/"
    : "vodsearch/wd/" + enc + "/";
  const html = fetchHtml(BASE + path);
  const items = parseCards(html, "");
  const hasMore = html.indexOf("vodsearch/page/" + (page + 1) + "/") >= 0;
  return { items, hasMore };
}

function metaValue(text, label) {
  const m = new RegExp(label + "\\s*[:：]\\s*(.+?)(?=\\s+(?:发行日期|番号|女优|类型|系列|发行商|导演|年代|语言|地区|标签|关键字)\\s*[:：]|$)").exec(text);
  return m ? m[1].trim() : "";
}
function detail(sourceId) {
  const slug = String(sourceId || "").trim();
  if (!slug) throw new Error(sourceName + "剧集 ID 为空");
  const html = fetchHtml(BASE + "vodplay/" + slug);
  let title = "";
  const tm = /<title>([\s\S]*?)<\/title>/i.exec(html);
  if (tm) title = stripTags(tm[1]).replace(/\s*-\s*麻豆传媒.*$/, "").trim();
  const og = /property\s*=\s*["']og:image["'][^>]*content\s*=\s*["']([^"']+)["']/i.exec(html)
    || /content\s*=\s*["']([^"']+)["'][^>]*property\s*=\s*["']og:image["']/i.exec(html);
  const descM = /name\s*=\s*["']description["'][^>]*content\s*=\s*["']([^"']*)["']/i.exec(html);
  const text = stripTags(html);
  const drama = toDrama(slug, title || slug, og ? absolute(og[1]) : "", "", "", "");
  const yearM = /(\d{4})/.exec(metaValue(text, "年代") || metaValue(text, "发行日期"));
  drama.year = yearM ? yearM[1] : "";
  drama.actors = metaValue(text, "女优");
  drama.area = metaValue(text, "地区");
  drama.categoryName = metaValue(text, "类型");
  const desc = descM ? unescapeHtml(descM[1]).trim() : "";
  drama.desc = desc; drama.intro = desc; drama.description = desc;
  drama.totalEpisode = 1; drama.episodeCount = 1;
  const chapters = [{
    id: host.chapterId(slug, "1"), source: host.source,
    title: "正片", currentEpisode: 1,
  }];
  return { drama, chapters };
}

function findMediaUrl(html) {
  const clean = String(html || "").replace(/\\\//g, "/");
  const m = /https?:\/\/[^\s"'<>\\]+?\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?/i.exec(clean);
  return m ? unescapeHtml(m[0]) : "";
}
function resolveMedia(task) {
  let slug = "";
  if (task && task.dramaId) slug = String(task.dramaId).split(":").slice(1).join(":");
  if (!slug && task && task.chapter && task.chapter.id) {
    const parts = String(task.chapter.id).split(":");
    slug = parts.slice(1, -1).join(":");
  }
  if (!slug) throw new Error(sourceName + "播放任务缺少剧集 ID");
  const pageUrl = BASE + "vodplay/" + slug;
  const html = fetchHtml(pageUrl);
  let url = "", referer = pageUrl;
  // 实测结构:播放器 iframe src = https://<轮换播放器域名>/?url=<明文 m3u8>
  const frameRe = /<iframe[^>]+src\s*=\s*["']([^"']+)["']/gi;
  let fm;
  while ((fm = frameRe.exec(html)) !== null && !url) {
    const src = absolute(fm[1], pageUrl);
    const q = /[?&]url=\s*([^&"']+)/i.exec(src);
    if (q) {
      let candidate = unescapeHtml(q[1]).trim();
      try { candidate = decodeURIComponent(candidate); } catch (e) { /* 明文则原样 */ }
      if (/^https?:\/\/.+\.(?:m3u8|mp4)/i.test(candidate)) {
        url = candidate;
        referer = "https://" + hostnameOf(src) + "/";
      }
    }
  }
  if (!url) url = findMediaUrl(html);
  if (!url) {
    // 播放器在 iframe 里(DPlayer):逐个抓非空 iframe 找 video.url
    const frames = [];
    const re = /<iframe[^>]+src\s*=\s*["']([^"']+)["']/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const src = absolute(m[1], pageUrl);
      if (src && src.indexOf("about:") !== 0) frames.push(src);
    }
    for (let i = 0; i < frames.length && !url; i++) {
      registerHost(frames[i]);
      try {
        const inner = fetchHtml(frames[i]);
        url = findMediaUrl(inner);
        if (url) referer = frames[i];
      } catch (e) { /* 广告 iframe 抓不到就跳过 */ }
    }
  }
  if (!url) throw new Error(sourceName + "未找到播放地址(播放器结构可能已变更)");
  registerHost(url);
  const media = {
    url, referer,
    credentials: { userAgent: "", referer, omitFetchMetadata: true },
  };
  return host.prepareWebMedia(media, sourceName);
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
