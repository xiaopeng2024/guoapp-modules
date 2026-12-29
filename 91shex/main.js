"use strict";
// 91SHEX (91shex.com) 站源:HTML 解析。首页推荐/最新+精选专题+成人短剧/日本AV小分类,备用域名自动切换。
const sourceName = "91SHEX";
const BASES = ["https://91shex.com", "https://zdmmmrtcbq.cc", "https://91shehub.net"];
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "recommend", name: "推荐", path: "/", pageParam: "recommend_page" },
  { id: "latest", name: "最新", path: "/", pageParam: "latest_page" },
  { id: "topic-yuixin", name: "热门专题-辛尤里", path: "/topic/yuixin/", pageParam: "new_page" },
  { id: "topic-hongkongdoll", name: "热门专题-玩偶姐姐", path: "/topic/hongkongdoll/", pageParam: "new_page" },
  { id: "topic-wanghuangyw", name: "热门专题-91社网黄合集", path: "/topic/wanghuangyw/", pageParam: "new_page" },
  { id: "topic-amateur", name: "热门专题-自拍系列", path: "/topic/amateur/", pageParam: "new_page" },
  { id: "topic-fancha-nvyou", name: "热门专题-反差女友", path: "/topic/fancha-nvyou/", pageParam: "new_page" },
  { id: "topic-xiaoyuan_suiren", name: "热门专题-学生校园", path: "/topic/xiaoyuan_suiren/", pageParam: "new_page" },
  { id: "topic-chuanmeichangp", name: "热门专题-厂牌传媒", path: "/topic/chuanmeichangp/", pageParam: "new_page" },
  { id: "topic-nvwang-heji", name: "热门专题-女同合集", path: "/topic/nvwang-heji/", pageParam: "new_page" },
  { id: "topic-sydagua", name: "热门专题-深夜大瓜", path: "/topic/sydagua/", pageParam: "new_page" },
  { id: "topic-aju", name: "热门专题-就是阿朱啊 (Aju)", path: "/topic/aju/", pageParam: "new_page" },
  { id: "topic-bayueweiyang", name: "热门专题-八月未央", path: "/topic/bayueweiyang/", pageParam: "new_page" },
  { id: "topic-baguabaoliao", name: "热门专题-明星黑料", path: "/topic/baguabaoliao/", pageParam: "new_page" },
  { id: "topic-st-zhan", name: "热门专题-ST站主播", path: "/topic/st-zhan/", pageParam: "new_page" },
  { id: "topic-av-jieshuo", name: "热门专题-水果派解说", path: "/topic/av-jieshuo/", pageParam: "new_page" },
  { id: "topic-haijiao-heji", name: "热门专题-海角社区", path: "/topic/haijiao-heji/", pageParam: "new_page" },
  { id: "topic-wanwushequ", name: "热门专题-玩物社区", path: "/topic/wanwushequ/", pageParam: "new_page" },
  { id: "topic-fc2-ppv", name: "热门专题-FC2无码", path: "/topic/fc2-ppv/", pageParam: "new_page" },
  { id: "topic-ebony", name: "热门专题-黑人系列", path: "/topic/ebony/", pageParam: "new_page" },
  { id: "topic-redianzhuizong", name: "热门专题-热点追踪", path: "/topic/redianzhuizong/", pageParam: "new_page" },
  { id: "topic-aiuncensored", name: "热门专题-91成人短剧", path: "/topic/aiuncensored/", pageParam: "new_page" },
  { id: "topic-tanhua_91", name: "热门专题-探花精选", path: "/topic/tanhua_91/", pageParam: "new_page" },
  { id: "topic-fanchamm", name: "热门专题-红人密档", path: "/topic/fanchamm/", pageParam: "new_page" },
  { id: "topic-voyeurmaster", name: "热门专题-厕拍大神", path: "/topic/voyeurmaster/", pageParam: "new_page" },
  { id: "ai-dunju", name: "成人短剧-AI短剧", path: "/video/ai-dunju/", pageParam: "page" },
  { id: "ai-manju", name: "成人短剧-AI漫剧", path: "/video/ai-manju/", pageParam: "page" },
  { id: "av-gaoqingwuma", name: "日本AV-高清无码", path: "/video/av-gaoqingwuma/", pageParam: "page" },
  { id: "av-cosplay", name: "日本AV-丝袜制服", path: "/video/av-cosplay/", pageParam: "page" },
  { id: "av-chinese", name: "日本AV-中文字幕", path: "/video/av-chinese/", pageParam: "page" },
  { id: "av-duorenqunp", name: "日本AV-多人群P", path: "/video/av-duorenqunp/", pageParam: "page" },
  { id: "av-roleplay", name: "日本AV-经典剧情", path: "/video/av-roleplay/", pageParam: "page" },
  { id: "av-amateur", name: "日本AV-清纯素人", path: "/video/av-amateur/", pageParam: "page" },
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
  if (!h || h.indexOf("91shex.") >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function parseCards(html, categoryName, onlyKind) {
  const items = [], seen = {};
  const re = /href=["']\/(collection|post|topic)\/([A-Za-z0-9][A-Za-z0-9_-]*)\/?["']/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (onlyKind && m[1] !== onlyKind) continue;
    const id = m[1] + "-" + m[2];
    if (seen[id]) continue;
    const windowHtml = html.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const src = /data-(?:enc-)?src=["']([^"']+)["']/i.exec(img[0]) || /(?:data-original|src)=["']([^"']+)["']/i.exec(img[0]);
      cover = src && src[1].indexOf("blob:") !== 0 ? absolute(src[1]) : "";
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? decode(a[1]).trim() : "";
    }
    if (!title) {
      const h = /<h[23][^>]*>([\s\S]*?)<\/h[23]>/i.exec(windowHtml);
      title = h ? stripTags(h[1]) : id;
    }
    const ep = /(\d+)集/.exec(windowHtml);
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
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  if (page > 1 && !entry.pageParam) return { items: [], hasMore: false };
  const path = entry.path + (entry.pageParam ? "?" + entry.pageParam + "=" + page : "");
  const kind = (entry.id === "recommend" || entry.id === "latest" || entry.id.indexOf("topic-") === 0) ? "post" : "collection";
  const items = parseCards(fetchHtml(path), entry.name, kind);
  return { items, hasMore: !!entry.pageParam && items.length >= 12 };
}
function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  const path = "/search/" + encodeURIComponent(q.toLowerCase()) + "/" + (page > 1 ? "page/" + page + "/" : "");
  const items = parseCards(fetchHtml(path), "");
  return { items, hasMore: items.length >= 12 };
}
function detail(sourceId) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error(sourceName + "影片 ID 为空");
  const html = fetchHtml("/" + id.replace("-", "/") + "/");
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
  const epRe = /data-video-id="(\d+)" data-episode="(\d+)" title="([^"]*)"/g;
  const eps = [];
  let em;
  while ((em = epRe.exec(html)) !== null) eps.push({ vid: em[1], ep: Number(em[2]), title: decode(em[3]) });
  for (let wp = 2; wp <= 10; wp++) {
    if (html.indexOf("works_page=" + wp) < 0) break;
    try {
      const more = fetchHtml("/" + id.replace("-", "/") + "/?works_page=" + wp);
      const re2 = /data-video-id="(\d+)" data-episode="(\d+)" title="([^"]*)"/g;
      let m2, added = 0;
      while ((m2 = re2.exec(more)) !== null) { eps.push({ vid: m2[1], ep: Number(m2[2]), title: decode(m2[3]) }); added++; }
      if (!added) break;
    } catch (e) { break; }
  }
  if (eps.length) {
    const seenVid = {};
    for (let i = eps.length - 1; i >= 0; i--) {
      if (seenVid[eps[i].vid]) eps.splice(i, 1);
      else seenVid[eps[i].vid] = true;
    }
    eps.sort((a, b) => a.ep - b.ep);
    chapters = eps.map((e) => ({
      id: host.chapterId(id, /^\d+$/.test(e.vid) ? "vid-" + e.vid : "link-" + e.vid), source: host.source,
      title: "第" + e.ep + "集", currentEpisode: e.ep,
    }));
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
  let vid = "";
  const vidMatch = /^vid-(\d+)$/.exec(chapterKey);
  if (vidMatch) vid = vidMatch[1];
  const linkMatch = /^link-((?:post|collection)-\d+)$/.exec(chapterKey);
  if (linkMatch) id = linkMatch[1];
  const playPath = "/" + id.replace("-", "/") + "/";
  if (!vid) {
    const html = fetchHtml(playPath);
    const first = /data-video-id="(\d+)"/.exec(html);
    if (first) vid = first[1];
  }
  if (!vid && id.indexOf("post-") === 0) {
    const postId = id.slice(5);
    const resp = host.fetch({
      method: "POST", url: BASE + "/api/posts/" + postId + "/playback",
      headers: { "User-Agent": UA, Accept: "application/json", "Content-Type": "application/json", "X-HG-Public-JSON": "1", Referer: BASE + playPath },
      body: "{}", timeoutMs: 20000, anyStatus: true,
    });
    const rep = JSON.parse(resp.body);
    let u = rep.data && rep.data.streams && rep.data.streams.main;
    if (!u && rep.data && rep.data.videos && rep.data.videos[0]) {
      const v = rep.data.videos[0];
      u = (v.streams && v.streams.main) || v.url || v.m3u8 || v.src || "";
    }
    if (u) { registerHost(u); return host.finishMedia({ url: u, referer: BASE + playPath }); }
  }
  if (!vid) throw new Error(sourceName + "未找到播放地址");
  const response = host.fetch({
    method: "POST", url: BASE + "/api/videos/" + vid + "/playback",
    headers: { "User-Agent": UA, Accept: "application/json", "Content-Type": "application/json", "X-HG-Public-JSON": "1", Referer: BASE + playPath },
    body: "{}", timeoutMs: 20000,
  });
  const reply = JSON.parse(response.body);
  const url = reply.data && reply.data.streams && reply.data.streams.main;
  if (!url) throw new Error(sourceName + "播放接口返回失败");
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
