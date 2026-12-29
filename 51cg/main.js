"use strict";
// 51吃瓜 (51cg1.com, WordPress 文章站) 站源:HTML 解析。大分类在前、小分类平铺,备用域名自动切换。
const sourceName = "51吃瓜";
const BASES = ["https://51cg1.com", "https://51cgf41.com", "https://cg51.com", "https://cgicg30.com", "https://cgicg31.com"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "wpcz", name: "今日吃瓜" }, { id: "cbdj", name: "AI成人短剧" }, { id: "mrds", name: "每日大赛" },
  { id: "whhj", name: "网黄黑料" }, { id: "mrdg", name: "吃瓜榜单" }, { id: "qghj", name: "瓜友点播" },
  { id: "rdsj", name: "热门大瓜" }, { id: "bkdg", name: "必看大瓜" },
  { id: "ysyl", name: "成人视频" }, { id: "lldd", name: "伦理道德" }, { id: "sjdy", name: "三级电影" },
  { id: "zkbt", name: "重口变态" }, { id: "mhxs", name: "漫画小说" }, { id: "fljx", name: "福利姬写真" },
  { id: "crdm", name: "成人动漫" }, { id: "asmr", name: "ASMR" }, { id: "dywh", name: "抖音网红" },
  { id: "mxhl", name: "明星黑料" }, { id: "xyxs", name: "校园学生" }, { id: "whzb", name: "网红主播" },
  { id: "thpc", name: "探花嫖娼" }, { id: "tpxm", name: "偷拍泄密" }, { id: "cgdg", name: "吃瓜曝光" },
  { id: "hwhw", name: "海外华人" }, { id: "zcsh", name: "职场社会" }, { id: "fcyr", name: "反差淫妻" },
  { id: "lmtr", name: "绿帽NTR" }, { id: "llcg", name: "乱伦出轨" }, { id: "mxbg", name: "明星八卦" },
  { id: "lqzk", name: "猎奇重口" }, { id: "zssj", name: "真实事件" }, { id: "jrhl", name: "今日黑料" },
  { id: "fcb", name: "反差婊" }, { id: "mxg", name: "明星瓜" },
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
  if (!h || /51cg|cg51|chigua|cgicg/.test(h) || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /<div class="post-card" id="post-card-(\d+)"[^>]*>([\s\S]*?)<h2 class="post-card-title"[^>]*>([\s\S]*?)<\/h2>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1];
    if (seen[id]) continue;
    const coverMatch = /[xz]-bg-loader-url=["']([^"']+)["']/i.exec(m[2]);
    const cover = absolute(coverMatch ? coverMatch[1] : "");
    const title = stripTags(m[3]) || id;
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
  const path = "/category/" + entry.id + "/" + (page > 1 ? page + "/" : "");
  const items = parseCards(fetchHtml(path), entry.name);
  return { items, hasMore: items.length >= 20 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = "/search/" + encodeURIComponent(q) + "/" + (page > 1 ? page + "/" : "");
  const items = parseCards(fetchHtml(path), "");
  return { items, hasMore: items.length >= 20 };
}
function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/archives/" + encodeURIComponent(id) + "/");
  let title = id;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || /<title>([^<]+)<\/title>/i.exec(html);
  if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;
  let cover = "";
  const pic = /https?:\/\/pic\.[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/i.exec(html);
  if (pic) cover = pic[0];
  if (!cover) {
    const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
    if (og && og[1].indexOf("social-default") < 0) cover = absolute(og[1]);
  }
  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();
  let chapters = [{ id: host.chapterId(id, "auto-1"), source: host.source, title: "HD", currentEpisode: 1 }];
  if (!findMedia(html)) {
    const linkRe = /<a[^>]+href=["']\/archives\/(\d+)\/["'][^>]*>([\s\S]*?)<\/a>/gi;
    const subs = [], seenSub = {};
    let lm;
    while ((lm = linkRe.exec(html)) !== null) {
      const text = stripTags(lm[2]);
      if (lm[1] === id || seenSub[lm[1]]) continue;
      if (!/(点我|点击|查看详情)/.test(text)) continue;
      seenSub[lm[1]] = true;
      subs.push({ subId: lm[1], title: text.replace(/^[👉\s]+/, "").replace(/^点我查看详情帖\s*/, "") || text });
    }
    if (subs.length) {
      chapters = subs.map((sub, i) => ({
        id: host.chapterId(id, "sub-" + sub.subId), source: host.source,
        title: sub.title, currentEpisode: i + 1,
      }));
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
  let playId = id;
  const chapterKey = task && task.chapter && task.chapter.id
    ? String(task.chapter.id).split(":").slice(2).join(":") : "";
  const subMatch = /^sub-(\d+)$/.exec(chapterKey);
  if (subMatch) playId = subMatch[1];
  const playPath = "/archives/" + playId + "/";
  const html = fetchHtml(playPath);
  let url = findMedia(html);
  if (!url) {
    // 图文合集帖:跟随"点我查看详情帖"链接到子帖找视频
    const linkRe = /href=["']\/archives\/(\d+)\/["'][^>]*>[^<]*(?:点我|点击|查看详情)/g;
    let lm, tried = 0;
    while ((lm = linkRe.exec(html)) !== null && tried < 5) {
      if (lm[1] === id) continue;
      tried++;
      try {
        const sub = fetchHtml("/archives/" + lm[1] + "/");
        url = findMedia(sub);
        if (url) break;
      } catch (e) { /* 继续下一篇 */ }
    }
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
  if (!url) throw new Error(sourceName + "这篇没有视频（图文帖）或播放地址未公开");
  registerHost(url);
  return host.finishMedia({ url, referer: BASE + playPath });
}

function coverDecrypt() {
  return {
    type: "aes-cbc",
    key: "66356439363564663735333336323730",
    iv: "39376236303339346162633266626531",
    padding: "pkcs7",
  };
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia, coverDecrypt };
