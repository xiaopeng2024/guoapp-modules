"use strict";
// JAVMenu (javmenu.com/zh) 站源:HTML 解析。
const sourceName = "JAVMenu";
const BASE = "https://javmenu.com/zh";
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

const CATEGORIES = [
  { id: "censored-online", name: "有码·在线看" },
  { id: "uncensored-online", name: "无码·在线看" },
  { id: "western-online", name: "欧美·在线看" },
  { id: "fc2-online", name: "FC2·在线看" },
  { id: "hanime-online", name: "成人动画·在线看" },
  { id: "chinese-online", name: "国产·在线看" },
  { id: "censored", name: "有码" },
  { id: "uncensored", name: "无码" },
  { id: "western", name: "欧美" },
  { id: "fc2", name: "FC2" },
  { id: "hanime", name: "成人动画" },
  { id: "chinese", name: "国产" },
  { id: "ai-short-dramas", name: "AI短剧" },
];

function fetchHtml(url) {
  const response = host.fetchText({
    url,
    headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", Referer: BASE + "/" },
    timeoutMs: 30000, followRedirects: true,
  });
  return typeof response === "string" ? response : response.body;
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
  try { return host.resolveUrl(BASE + "/", ref); } catch (e) { return "https://javmenu.com" + ref; }
}
function hostnameOf(url) {
  const m = /^https?:\/\/([^\/:?#]+)/i.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}
function registerHost(url) {
  const h = hostnameOf(url);
  if (!h || h === "javmenu.com" || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

const CODE_RE = /^[A-Za-z0-9]{1,20}(?:-[A-Za-z0-9]{1,20})+$/;
function parseCards(html, categoryName) {
  const items = [], seen = {};
  // 卡片: <a href="/zh/番号"> ... <img ...> ... </a> 与文字链接同 href
  const re = /<a[^>]+href=["'](?:https?:\/\/javmenu\.com)?\/zh\/([A-Za-z0-9][A-Za-z0-9-]{2,30})["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const code = m[1].toUpperCase();
    const inner = m[2];
    if (!CODE_RE.test(code)) continue;
    // 跳过分类/功能路径
    if (/^(CENSORED|UNCENSORED|WESTERN|FC2|HANIME|CHINESE|AI-SHORT-DRAMAS|SEARCH|RANK|ACTRESS|CODE|TAG|MAKER|GAMES|LOGIN)$/.test(code)) continue;
    const img = /<img[^>]+>/i.exec(inner);
    let cover = "", alt = "";
    if (img) {
      const ds = /data-src=["']([^"']+)["']/i.exec(img[0]);
      const src = /src=["']([^"']+)["']/i.exec(img[0]);
      cover = absolute((ds && ds[1]) || (src && src[1]) || "");
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      alt = a ? decode(a[1]) : "";
    }
    const text = stripTags(inner);
    if (seen[code]) {
      // 文字链接补标题
      const prev = seen[code];
      if (!prev.title || prev.title === code) {
        const t = text.replace(/^NEW\s*/i, "").replace(new RegExp("^" + code + "\\s*"), "").replace(/^\d{4}-\d{2}-\d{2}\s*/, "").trim();
        if (t) { prev.title = code + " " + t; prev.name = prev.title; }
      }
      if (!prev.cover && cover) { prev.cover = cover; prev.coverUrl = cover; }
      continue;
    }
    let title = alt.replace(/\s*-\s*JAV目录大全.*$/i, "").trim();
    if (!title) title = code;
    const drama = {
      id: host.dramaId(code), source: host.source, sourceId: code,
      title, name: title, channelName: sourceName,
      categoryName: categoryName || "",
      cover, coverUrl: cover,
      remark: code, totalEpisode: 1, episodeCount: 1,
    };
    seen[code] = drama;
    items.push(drama);
  }
  return items;
}
function hasNext(html, page) {
  return new RegExp("[?&]page=" + (page + 1) + "(?:[\"'&]|$)").test(html);
}

function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const cat = category || "censored-online";
  const entry = CATEGORIES.filter((c) => c.id === cat)[0];
  const html = fetchHtml(BASE + "/" + cat.replace("-online", "/online") + (page > 1 ? "?page=" + page : ""));
  const items = parseCards(html, entry ? entry.name : "");
  return { items, hasMore: items.length >= 20 && hasNext(html, page) };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const html = fetchHtml(BASE + "/search/" + encodeURIComponent(q) + (page > 1 ? "?page=" + page : ""));
  const items = parseCards(html, "");
  return { items, hasMore: items.length >= 20 && hasNext(html, page) };
}
function detail(sourceId) {
  const code = String(sourceId || "").trim().toUpperCase();
  if (!code) throw new Error(sourceName + "番号为空");
  const html = fetchHtml(BASE + "/" + encodeURIComponent(code));
  let title = code;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (h1) title = stripTags(h1[1]) || code;
  let cover = "";
  const poster = /poster=["']([^"']+)["']/i.exec(html) || /"poster"\s*:\s*"([^"]+)"/i.exec(html);
  if (poster) cover = absolute(poster[1]);
  if (!cover) {
    const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
    if (og) cover = absolute(og[1]);
  }
  // 资料表拼简介
  const fields = [];
  const rowRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>\s*<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
  let r;
  while ((r = rowRe.exec(html)) !== null && fields.length < 10) {
    const k = stripTags(r[1]), v = stripTags(r[2]);
    if (k && v && k.length <= 8) fields.push(k + "：" + v);
  }
  const desc = fields.join(" · ");
  const drama = {
    id: host.dramaId(code), source: host.source, sourceId: code,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, remark: code,
    desc, intro: desc, description: desc,
    totalEpisode: 1, episodeCount: 1,
  };
  return { drama, chapters: [{ id: host.chapterId(code, "auto-1"), source: host.source, title: "正片", currentEpisode: 1 }] };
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
      const url = m[0];
      if (/preview|trailer|sample/i.test(url)) continue;
      return url;
    }
  }
  return "";
}
function resolveMedia(task) {
  let code = "";
  if (task && task.dramaId) code = String(task.dramaId).split(":").slice(1).join(":");
  code = code.trim().toUpperCase();
  if (!code) throw new Error(sourceName + "播放任务缺少番号");
  const pageUrl = BASE + "/" + encodeURIComponent(code);
  const html = fetchHtml(pageUrl);
  let url = findMedia(html);
  if (!url) {
    // 播放器配置可能在内嵌 JSON 的 url/source 字段(无扩展名)
    const cfg = /"(?:url|source|file|src)"\s*:\s*"(https?:\/\/[^"]+)"/i.exec(decode(html).replace(/\\\//g, "/"));
    if (cfg && !/\.(jpg|png|webp|gif|css|js)(\?|$)/i.test(cfg[1])) url = cfg[1];
  }
  if (!url) throw new Error(sourceName + "未找到播放地址（可能需登录或接口加载）");
  registerHost(url);
  return host.finishMedia({ url, referer: pageUrl });
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
