"use strict";
// CableAV (cableav.video) 站源:HTML 解析 + iframe 跟随。
const sourceName = "CableAV";
const BASES = ["https://cableav.video", "https://cav56.xyz"];
const BASE_HOSTS = BASES.map(hostnameOf);
let BASE = BASES[0];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 导航大分类(网站顺序)
const CATEGORIES = [
  { id: "c0_0", name: "最近更新", path: "/t/latest", pagePath: "/t/latest?page={page}" },
  { id: "c1_0", name: "全部AV大全", path: "/t/AV%E5%A4%A7%E5%85%A8", pagePath: "/t/AV%E5%A4%A7%E5%85%A8?page={page}" },
  { id: "c1_1", name: "AV大全精选", path: "/t/AV%E5%A4%A7%E5%85%A8/AV%E5%A4%A7%E5%85%A8%E7%B2%BE%E9%80%89", pagePath: "/t/AV%E5%A4%A7%E5%85%A8/AV%E5%A4%A7%E5%85%A8%E7%B2%BE%E9%80%89?page={page}" },
  { id: "c1_2", name: "中文字幕", path: "/t/AV%E5%A4%A7%E5%85%A8/%E4%B8%AD%E6%96%87%E5%AD%97%E5%B9%95", pagePath: "/t/AV%E5%A4%A7%E5%85%A8/%E4%B8%AD%E6%96%87%E5%AD%97%E5%B9%95?page={page}" },
  { id: "c1_3", name: "日本有码", path: "/t/AV%E5%A4%A7%E5%85%A8/%E6%97%A5%E6%9C%AC%E6%9C%89%E7%A0%81", pagePath: "/t/AV%E5%A4%A7%E5%85%A8/%E6%97%A5%E6%9C%AC%E6%9C%89%E7%A0%81?page={page}" },
  { id: "c1_4", name: "无码破解", path: "/t/AV%E5%A4%A7%E5%85%A8/%E6%97%A0%E7%A0%81%E7%A0%B4%E8%A7%A3", pagePath: "/t/AV%E5%A4%A7%E5%85%A8/%E6%97%A0%E7%A0%81%E7%A0%B4%E8%A7%A3?page={page}" },
  { id: "c1_5", name: "日本无码", path: "/t/AV%E5%A4%A7%E5%85%A8/%E6%97%A5%E6%9C%AC%E6%97%A0%E7%A0%81", pagePath: "/t/AV%E5%A4%A7%E5%85%A8/%E6%97%A5%E6%9C%AC%E6%97%A0%E7%A0%81?page={page}" },
  { id: "c2_0", name: "全部探花", path: "/t/%E6%8E%A2%E8%8A%B1", pagePath: "/t/%E6%8E%A2%E8%8A%B1?page={page}" },
  { id: "c2_1", name: "探花精选", path: "/t/%E6%8E%A2%E8%8A%B1/%E6%8E%A2%E8%8A%B1%E7%B2%BE%E9%80%89", pagePath: "/t/%E6%8E%A2%E8%8A%B1/%E6%8E%A2%E8%8A%B1%E7%B2%BE%E9%80%89?page={page}" },
  { id: "c3_0", name: "全部国产AV", path: "/t/%E5%9B%BD%E4%BA%A7AV", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV?page={page}" },
  { id: "c3_1", name: "国产AV精选", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%9B%BD%E4%BA%A7AV%E7%B2%BE%E9%80%89", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%9B%BD%E4%BA%A7AV%E7%B2%BE%E9%80%89?page={page}" },
  { id: "c3_2", name: "糖心vlog", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%B3%96%E5%BF%83vlog", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%B3%96%E5%BF%83vlog?page={page}" },
  { id: "c3_3", name: "星空无限传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%98%9F%E7%A9%BA%E6%97%A0%E9%99%90%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%98%9F%E7%A9%BA%E6%97%A0%E9%99%90%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_4", name: "香蕉视频", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E9%A6%99%E8%95%89%E8%A7%86%E9%A2%91", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E9%A6%99%E8%95%89%E8%A7%86%E9%A2%91?page={page}" },
  { id: "c3_5", name: "蜜桃影像", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%9C%9C%E6%A1%83%E5%BD%B1%E5%83%8F", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%9C%9C%E6%A1%83%E5%BD%B1%E5%83%8F?page={page}" },
  { id: "c3_6", name: "天美传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%A4%A9%E7%BE%8E%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%A4%A9%E7%BE%8E%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_7", name: "萝莉原创", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%90%9D%E8%8E%89%E5%8E%9F%E5%88%9B", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%90%9D%E8%8E%89%E5%8E%9F%E5%88%9B?page={page}" },
  { id: "c3_8", name: "爱豆传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%88%B1%E8%B1%86%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%88%B1%E8%B1%86%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_9", name: "焦点传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%84%A6%E7%82%B9%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%84%A6%E7%82%B9%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_10", name: "起点传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%B5%B7%E7%82%B9%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%B5%B7%E7%82%B9%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_11", name: "大象传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%A4%A7%E8%B1%A1%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%A4%A7%E8%B1%A1%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_12", name: "麻豆传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E9%BA%BB%E8%B1%86%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E9%BA%BB%E8%B1%86%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_13", name: "SA国际传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/SA%E5%9B%BD%E9%99%85%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/SA%E5%9B%BD%E9%99%85%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_14", name: "扣扣传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%89%A3%E6%89%A3%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%89%A3%E6%89%A3%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_15", name: "爱神传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%88%B1%E7%A5%9E%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%88%B1%E7%A5%9E%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_16", name: "果冻传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%9E%9C%E5%86%BB%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%9E%9C%E5%86%BB%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_17", name: "MODELME", path: "/t/%E5%9B%BD%E4%BA%A7AV/MODELME", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/MODELME?page={page}" },
  { id: "c3_18", name: "色控传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%89%B2%E6%8E%A7%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%89%B2%E6%8E%A7%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_19", name: "绝对领域", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%BB%9D%E5%AF%B9%E9%A2%86%E5%9F%9F", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%BB%9D%E5%AF%B9%E9%A2%86%E5%9F%9F?page={page}" },
  { id: "c3_20", name: "红斯灯影像", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%BA%A2%E6%96%AF%E7%81%AF%E5%BD%B1%E5%83%8F", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%BA%A2%E6%96%AF%E7%81%AF%E5%BD%B1%E5%83%8F?page={page}" },
  { id: "c3_21", name: "渡边传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%B8%A1%E8%BE%B9%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%B8%A1%E8%BE%B9%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_22", name: "乌托邦传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B9%8C%E6%89%98%E9%82%A6%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B9%8C%E6%89%98%E9%82%A6%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_23", name: "天使映画", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%A4%A9%E4%BD%BF%E6%98%A0%E7%94%BB", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%A4%A9%E4%BD%BF%E6%98%A0%E7%94%BB?page={page}" },
  { id: "c3_24", name: "杏吧传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%9D%8F%E5%90%A7%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%9D%8F%E5%90%A7%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_25", name: "麻麻传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E9%BA%BB%E9%BA%BB%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E9%BA%BB%E9%BA%BB%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_26", name: "三只狼传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B8%89%E5%8F%AA%E7%8B%BC%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B8%89%E5%8F%AA%E7%8B%BC%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_27", name: "西瓜影视", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%A5%BF%E7%93%9C%E5%BD%B1%E8%A7%86", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%A5%BF%E7%93%9C%E5%BD%B1%E8%A7%86?page={page}" },
  { id: "c3_28", name: "皇家华人", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%9A%87%E5%AE%B6%E5%8D%8E%E4%BA%BA", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%9A%87%E5%AE%B6%E5%8D%8E%E4%BA%BA?page={page}" },
  { id: "c3_29", name: "精东影业", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%B2%BE%E4%B8%9C%E5%BD%B1%E4%B8%9A", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%B2%BE%E4%B8%9C%E5%BD%B1%E4%B8%9A?page={page}" },
  { id: "c3_30", name: "兔子先生", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%85%94%E5%AD%90%E5%85%88%E7%94%9F", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%85%94%E5%AD%90%E5%85%88%E7%94%9F?page={page}" },
  { id: "c3_31", name: "91制片厂", path: "/t/%E5%9B%BD%E4%BA%A7AV/91%E5%88%B6%E7%89%87%E5%8E%82", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/91%E5%88%B6%E7%89%87%E5%8E%82?page={page}" },
  { id: "c3_32", name: "SWAG", path: "/t/%E5%9B%BD%E4%BA%A7AV/SWAG", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/SWAG?page={page}" },
  { id: "c3_33", name: "PsychopornTW", path: "/t/%E5%9B%BD%E4%BA%A7AV/PsychopornTW", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/PsychopornTW?page={page}" },
  { id: "c3_34", name: "抖阴", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%8A%96%E9%98%B4", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%8A%96%E9%98%B4?page={page}" },
  { id: "c3_35", name: "猫爪影像", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%8C%AB%E7%88%AA%E5%BD%B1%E5%83%8F", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E7%8C%AB%E7%88%AA%E5%BD%B1%E5%83%8F?page={page}" },
  { id: "c3_36", name: "辣椒原创", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%BE%A3%E6%A4%92%E5%8E%9F%E5%88%9B", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%BE%A3%E6%A4%92%E5%8E%9F%E5%88%9B?page={page}" },
  { id: "c3_37", name: "乐播传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B9%90%E6%92%AD%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B9%90%E6%92%AD%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_38", name: "乌鸦传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B9%8C%E9%B8%A6%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E4%B9%8C%E9%B8%A6%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_39", name: "迷你传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%BF%B7%E4%BD%A0%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E8%BF%B7%E4%BD%A0%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_40", name: "性梦者", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%80%A7%E6%A2%A6%E8%80%85", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E6%80%A7%E6%A2%A6%E8%80%85?page={page}" },
  { id: "c3_41", name: "开心鬼传媒", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%BC%80%E5%BF%83%E9%AC%BC%E4%BC%A0%E5%AA%92", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%BC%80%E5%BF%83%E9%AC%BC%E4%BC%A0%E5%AA%92?page={page}" },
  { id: "c3_42", name: "叮叮映画", path: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%8F%AE%E5%8F%AE%E6%98%A0%E7%94%BB", pagePath: "/t/%E5%9B%BD%E4%BA%A7AV/%E5%8F%AE%E5%8F%AE%E6%98%A0%E7%94%BB?page={page}" },
  { id: "c4_0", name: "全部自拍流出", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA?page={page}" },
  { id: "c4_1", name: "自拍流出精选", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA%E7%B2%BE%E9%80%89", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA%E7%B2%BE%E9%80%89?page={page}" },
  { id: "c4_2", name: "每日大赛", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%AF%8F%E6%97%A5%E5%A4%A7%E8%B5%9B", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%AF%8F%E6%97%A5%E5%A4%A7%E8%B5%9B?page={page}" },
  { id: "c4_3", name: "主题大赛", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E4%B8%BB%E9%A2%98%E5%A4%A7%E8%B5%9B", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E4%B8%BB%E9%A2%98%E5%A4%A7%E8%B5%9B?page={page}" },
  { id: "c4_4", name: "热搜吃瓜", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E7%83%AD%E6%90%9C%E5%90%83%E7%93%9C", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E7%83%AD%E6%90%9C%E5%90%83%E7%93%9C?page={page}" },
  { id: "c4_5", name: "校园流出", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%A0%A1%E5%9B%AD%E6%B5%81%E5%87%BA", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%A0%A1%E5%9B%AD%E6%B5%81%E5%87%BA?page={page}" },
  { id: "c4_6", name: "必撸大赛", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%BF%85%E6%92%B8%E5%A4%A7%E8%B5%9B", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%BF%85%E6%92%B8%E5%A4%A7%E8%B5%9B?page={page}" },
  { id: "c4_7", name: "反差泄密", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%8F%8D%E5%B7%AE%E6%B3%84%E5%AF%86", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%8F%8D%E5%B7%AE%E6%B3%84%E5%AF%86?page={page}" },
  { id: "c4_8", name: "网红黑料", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E7%BD%91%E7%BA%A2%E9%BB%91%E6%96%99", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E7%BD%91%E7%BA%A2%E9%BB%91%E6%96%99?page={page}" },
  { id: "c4_9", name: "猎奇重口", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E7%8C%8E%E5%A5%87%E9%87%8D%E5%8F%A3", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E7%8C%8E%E5%A5%87%E9%87%8D%E5%8F%A3?page={page}" },
  { id: "c4_10", name: "日本素人", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%97%A5%E6%9C%AC%E7%B4%A0%E4%BA%BA", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%97%A5%E6%9C%AC%E7%B4%A0%E4%BA%BA?page={page}" },
  { id: "c4_11", name: "明星大赛", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%98%8E%E6%98%9F%E5%A4%A7%E8%B5%9B", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%98%8E%E6%98%9F%E5%A4%A7%E8%B5%9B?page={page}" },
  { id: "c4_12", name: "cos写真", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/cos%E5%86%99%E7%9C%9F", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/cos%E5%86%99%E7%9C%9F?page={page}" },
  { id: "c4_13", name: "声控ASMR", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%A3%B0%E6%8E%A7ASMR", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%A3%B0%E6%8E%A7ASMR?page={page}" },
  { id: "c4_14", name: "寸止挑战", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%AF%B8%E6%AD%A2%E6%8C%91%E6%88%98", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%AF%B8%E6%AD%A2%E6%8C%91%E6%88%98?page={page}" },
  { id: "c4_15", name: "混剪PMV", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%B7%B7%E5%89%AAPMV", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E6%B7%B7%E5%89%AAPMV?page={page}" },
  { id: "c4_16", name: "原创投稿", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%8E%9F%E5%88%9B%E6%8A%95%E7%A8%BF", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%8E%9F%E5%88%9B%E6%8A%95%E7%A8%BF?page={page}" },
  { id: "c4_17", name: "全网参赛", path: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%85%A8%E7%BD%91%E5%8F%82%E8%B5%9B", pagePath: "/t/%E8%87%AA%E6%8B%8D%E6%B5%81%E5%87%BA/%E5%85%A8%E7%BD%91%E5%8F%82%E8%B5%9B?page={page}" },
  { id: "c5_0", name: "全部网红直播", path: "/t/%E7%BD%91%E7%BA%A2%E7%9B%B4%E6%92%AD", pagePath: "/t/%E7%BD%91%E7%BA%A2%E7%9B%B4%E6%92%AD?page={page}" },
  { id: "c5_1", name: "网红直播精选", path: "/t/%E7%BD%91%E7%BA%A2%E7%9B%B4%E6%92%AD/%E7%BD%91%E7%BA%A2%E7%9B%B4%E6%92%AD%E7%B2%BE%E9%80%89", pagePath: "/t/%E7%BD%91%E7%BA%A2%E7%9B%B4%E6%92%AD/%E7%BD%91%E7%BA%A2%E7%9B%B4%E6%92%AD%E7%B2%BE%E9%80%89?page={page}" },
  { id: "c6_0", name: "全部OnlyFans", path: "/t/OnlyFans", pagePath: "/t/OnlyFans?page={page}" },
  { id: "c6_1", name: "OnlyFans精选", path: "/t/OnlyFans/OnlyFans%E7%B2%BE%E9%80%89", pagePath: "/t/OnlyFans/OnlyFans%E7%B2%BE%E9%80%89?page={page}" }
];

function hostnameOf(url) {
  const m = /^https?:\/\/([^\/:?#]+)/i.exec(url || "");
  return m ? m[1].toLowerCase() : "";
}

function registerHost(url) {
  const h = hostnameOf(url);
  if (!h || BASE_HOSTS.indexOf(h) >= 0 || typeof host.setDynamicHosts !== "function") return;
  try {
    const cur = (typeof host.dynamicHosts === "function" && host.dynamicHosts()) || [];
    if (cur.indexOf(h) >= 0) return;
    host.setDynamicHosts(cur.concat([h]).slice(-8));
  } catch (e) { /* 后续请求会报错 */ }
}

function fetchHtml(path) {
  let lastError = null;
  const ordered = [BASE].concat(BASES.filter((b) => b !== BASE));
  for (const base of ordered) {
    try {
      const response = host.fetchText({
        url: base + path,
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", Referer: base + "/" },
        timeoutMs: 30000, followRedirects: true,
      });
      BASE = base;
      return typeof response === "string" ? response : ((response && response.body) || "");
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(sourceName + "请求失败");
}

function fetchUrlDetail(url, referer) {
  registerHost(url);
  const response = host.fetchText({
    url: url,
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      Referer: referer || (BASE + "/"),
    },
    timeoutMs: 30000, followRedirects: true,
  });
  if (typeof response === "string") return { body: response, finalUrl: url };
  return {
    body: (response && response.body) || "",
    finalUrl: (response && (response.finalUrl || response.url)) || url,
  };
}

function decode(text) {
  return String(text || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}

function decodeEscaped(str) {
  let s = String(str || "");
  s = s.replace(/%u([0-9a-fA-F]{4})/g, function (_, hex) {
    return String.fromCharCode(parseInt(hex, 16));
  });
  try {
    return decodeURIComponent(s);
  } catch (e) {
    return s.replace(/%([0-9a-fA-F]{2})/g, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
  }
}

function base64Decode(str) {
  const s = String(str || "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!s) return "";
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let i = 0; i < s.length; i += 4) {
    const c1 = chars.indexOf(s[i]);
    const c2 = chars.indexOf(s[i + 1]);
    const c3 = s[i + 2] && s[i + 2] !== "=" ? chars.indexOf(s[i + 2]) : -1;
    const c4 = s[i + 3] && s[i + 3] !== "=" ? chars.indexOf(s[i + 3]) : -1;
    if (c1 < 0 || c2 < 0) break;
    bytes.push((c1 << 2) | (c2 >> 4));
    if (c3 >= 0) bytes.push(((c2 & 15) << 4) | (c3 >> 2));
    if (c4 >= 0) bytes.push(((c3 & 3) << 6) | c4);
  }
  let pct = "";
  for (let i = 0; i < bytes.length; i++) {
    pct += "%" + ("0" + bytes[i].toString(16)).slice(-2);
  }
  try {
    return decodeURIComponent(pct);
  } catch (e) {
    let raw = "";
    for (let i = 0; i < bytes.length; i++) raw += String.fromCharCode(bytes[i]);
    return raw;
  }
}

function stripTags(html) {
  return decode(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function absolute(ref, baseUrl) {
  if (!ref) return "";
  ref = decode(ref).trim();
  if (ref.indexOf("//") === 0) return "https:" + ref;
  if (/^https?:\/\//i.test(ref)) return ref;
  const originBase = baseUrl || (BASE + "/");
  try { return host.resolveUrl(originBase, ref); } catch (e) {
    const origin = /^https?:\/\/[^/]+/i.exec(originBase);
    if (ref.indexOf("/") === 0 && origin) return origin[0] + ref;
    return originBase.replace(/\/[^/]*$/, "/") + ref;
  }
}

function parseCards(html, categoryName) {
  const items = [], seen = {};
  const re = /href=["']\/v\/(\d+)["']/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1];
    if (seen[id]) continue;
    const windowHtml = html.slice(m.index, m.index + 1500);
    const img = /<img[^>]+>/i.exec(windowHtml);
    let cover = "", title = "";
    if (img) {
      const src = /(?:data-src|data-original|src)=["']([^"']+)["']/i.exec(img[0]);
      if (src && src[1].indexOf("placeholder") < 0) cover = absolute(src[1]);
      const a = /alt=["']([^"']*)["']/i.exec(img[0]);
      title = a ? decode(a[1]).trim() : "";
    }
    if (!title) {
      const h = /<h3[^>]*>([^<]+)<\/h3>/i.exec(windowHtml);
      if (h) title = decode(h[1]).trim();
    }
    if (!title) continue;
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

function extractPlayPaths(html, id) {
  const paths = [], seen = {};
  const re = /<a\b[^>]*href=["']((?:\/index\.php\/vod\/play\/id\/(\d+)\/sid\/(\d+)\/nid\/(\d+)\.html)|\/play\/(\d+)\/(\d+)\/(\d+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const vid = m[2] || m[5];
    if (id && vid !== String(id)) continue;
    const path = "/index.php/vod/play/id/" + vid + "/sid/" + (m[3] || m[6]) + "/nid/" + (m[4] || m[7]) + ".html";
    if (seen[path]) continue;
    seen[path] = true;
    const label = stripTags(m[8]);
    paths.push({
      path,
      sid: m[3] || m[6],
      nid: m[4] || m[7],
      title: label && label.length <= 20 ? label : ("线路" + (paths.length + 1)),
    });
  }
  if (!paths.length) {
    const re2 = /\/index\.php\/vod\/play\/id\/(\d+)\/sid\/(\d+)\/nid\/(\d+)\.html/gi;
    while ((m = re2.exec(html)) !== null) {
      if (id && m[1] !== String(id)) continue;
      const path = m[0];
      if (seen[path]) continue;
      seen[path] = true;
      paths.push({
        path,
        sid: m[2],
        nid: m[3],
        title: "线路" + (paths.length + 1),
      });
    }
  }
  return paths;
}

function categories() { return CATEGORIES; }
function validCategory(category) {
  return category === "" || CATEGORIES.some((c) => c.id === category);
}
function catalogPage(page, category) {
  const entry = CATEGORIES.filter((c) => c.id === category)[0] || CATEGORIES[0];
  if (page > 1 && !entry.pagePath) return { items: [], hasMore: false };
  const path = page > 1 ? entry.pagePath.replace("{page}", page) : entry.path;
  let html = fetchHtml(path);
  if (entry.id === "recommend") {
    const start = html.indexOf("精品推荐");
    if (start >= 0) html = html.slice(start, start + 120000);
  }
  const items = parseCards(html, entry.name);
  return { items: entry.id === "recommend" ? items.slice(0, 16) : items, hasMore: !!entry.pagePath && items.length >= 10 };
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
  const html = fetchHtml("/v/" + encodeURIComponent(id));
  let title = id;
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || /<title>([^<]+)<\/title>/i.exec(html);
  if (h1) title = stripTags(h1[1]).split(/[-_|]/)[0].trim() || id;
  let cover = "";
  const og = /property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (og) cover = absolute(og[1]);
  let desc = "";
  const ogd = /property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html);
  if (ogd) desc = decode(ogd[1]).trim();

  const playLinks = extractPlayPaths(html, id);
  const chapters = playLinks.length
    ? playLinks.map((p, idx) => ({
        id: host.chapterId(id, p.sid + "-" + p.nid),
        source: host.source,
        title: playLinks.length === 1 ? "HD" : p.title,
        currentEpisode: idx + 1,
      }))
    : [{ id: host.chapterId(id, "1-1"), source: host.source, title: "HD", currentEpisode: 1 }];

  const drama = {
    id: host.dramaId(id), source: host.source, sourceId: id,
    title, name: title, channelName: sourceName, categoryName: "",
    cover, coverUrl: cover, desc, intro: desc, description: desc,
    totalEpisode: chapters.length, episodeCount: chapters.length,
  };
  return { drama, chapters };
}

function isBadMediaUrl(u) {
  return /vod\.jpg|preview|trailer|poster|thumb|\.(?:jpg|jpeg|png|gif|webp|css|js)(?:\?|$)/i.test(u || "");
}

function isDirectMedia(u) {
  return /\.(?:m3u8|mp4|flv|webm)(?:\?|$)/i.test(String(u || "").trim()) && !isBadMediaUrl(u);
}

function extractJsonObject(text, startIdx) {
  const openIdx = text.indexOf("{", startIdx);
  if (openIdx < 0) return null;
  let depth = 0, inStr = false, quote = "", escaped = false;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) inStr = false;
    } else {
      if (ch === '"' || ch === "'") { inStr = true; quote = ch; }
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(text.slice(openIdx, i + 1)); } catch (e) { return null; }
        }
      }
    }
  }
  return null;
}

function parsePlayerInfo(html) {
  const m = /(?:var\s+)?(?:player_aaaa|player_data)\s*=\s*/i.exec(html || "");
  if (!m) return null;
  const obj = extractJsonObject(html, m.index + m[0].length);
  let rawUrl = "", encrypt = 0, from = "";
  if (obj && typeof obj === "object") {
    rawUrl = obj.url || "";
    encrypt = Number(obj.encrypt) || 0;
    from = obj.from || "";
  } else {
    const slice = html.slice(m.index, m.index + 8000);
    const um = /["']url["']\s*:\s*["']([^"']+)["']/i.exec(slice);
    const em = /["']encrypt["']\s*:\s*["']?(\d+)["']?/i.exec(slice);
    const fm = /["']from["']\s*:\s*["']([^"']*)["']/i.exec(slice);
    rawUrl = um ? um[1] : "";
    encrypt = em ? Number(em[1]) : 0;
    from = fm ? fm[1] : "";
  }
  if (!rawUrl) return null;
  let url = String(rawUrl).replace(/\\\//g, "/").trim();
  if (encrypt === 1) {
    url = decodeEscaped(url);
  } else if (encrypt === 2) {
    url = decodeEscaped(base64Decode(url));
  } else if (/^https?%3A%2F%2F/i.test(url)) {
    url = decodeEscaped(url);
  } else if (!/^https?:\/\//i.test(url) && url.indexOf("/") !== 0 && /^[A-Za-z0-9+/=_-]{16,}$/.test(url)) {
    const b64 = decodeEscaped(base64Decode(url));
    if (/^https?:\/\//i.test(b64) || /\.(?:m3u8|mp4)/i.test(b64)) url = b64;
  }
  url = decode(url).replace(/\\\//g, "/").trim();
  return { url, from, encrypt };
}

function findMedia(html, baseUrl) {
  if (!html) return "";
  const text = decode(html)
    .replace(/\\u002f/gi, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\u003d/gi, "=")
    .replace(/\\u003f/gi, "?")
    .replace(/\\\\\//g, "/")
    .replace(/\\\//g, "/");

  const patterns = [
    /https?:\/\/[^\s"'<>\\)\]}]+\.m3u8(?:\?[^\s"'<>\\)\]}]*)?/gi,
    /https?:\/\/[^\s"'<>\\)\]}]+\.mp4(?:\?[^\s"'<>\\)\]}]*)?/gi,
    /\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<>\\)\]}]+\.m3u8(?:\?[^\s"'<>\\)\]}]*)?/gi,
    /\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<>\\)\]}]+\.mp4(?:\?[^\s"'<>\\)\]}]*)?/gi,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const candidate = absolute(m[0], baseUrl);
      if (isBadMediaUrl(candidate)) continue;
      return candidate;
    }
  }

  const encPatterns = [
    /https?%3A%2F%2F[^\s"'<>\\&]+?\.m3u8(?:%3F[^\s"'<>\\&]*)?/gi,
    /https?%3A%2F%2F[^\s"'<>\\&]+?\.mp4(?:%3F[^\s"'<>\\&]*)?/gi,
  ];
  for (const re of encPatterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const candidate = decodeEscaped(m[0]);
      if (/^https?:\/\//i.test(candidate) && !isBadMediaUrl(candidate)) return candidate;
    }
  }

  const relPatterns = [
    /["'](\/[^\s"'<>\\]+\.m3u8(?:\?[^\s"'<>\\]*)?)["']/gi,
    /["'](\/[^\s"'<>\\]+\.mp4(?:\?[^\s"'<>\\]*)?)["']/gi,
  ];
  for (const re of relPatterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const candidate = absolute(m[1], baseUrl);
      if (!isBadMediaUrl(candidate)) return candidate;
    }
  }

  const videoTag = /<(?:video|source)\b[^>]*\bsrc=["']([^"']+)["']/gi;
  let vm;
  while ((vm = videoTag.exec(text)) !== null) {
    const candidate = absolute(vm[1], baseUrl);
    if (/^https?:\/\//i.test(candidate) && !isBadMediaUrl(candidate)) return candidate;
  }

  return "";
}

function extractIframes(html, baseUrl) {
  const urls = [], seen = {};
  const re = /<iframe\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = re.exec(html || "")) !== null) {
    const raw = decode(m[1]).trim();
    if (!raw || /^(?:about:|javascript:|data:)/i.test(raw)) continue;
    const u = absolute(raw, baseUrl);
    if (!u || seen[u]) continue;
    if (/googlesyndication|doubleclick|adservice|\/ads?\//i.test(u)) continue;
    seen[u] = true;
    urls.push(u);
  }
  return urls;
}

function resolveExternalPlayer(frameUrl, referer, depth) {
  if (!frameUrl || depth > 2) return null;
  const inlineMedia = findMedia(frameUrl, frameUrl);
  if (inlineMedia) {
    registerHost(inlineMedia);
    return host.finishMedia({ url: inlineMedia, referer: frameUrl });
  }
  let res;
  try {
    res = fetchUrlDetail(frameUrl, referer);
  } catch (e) {
    return null;
  }
  const body = res.body;
  const finalUrl = res.finalUrl || frameUrl;
  if (!body) return null;

  // 兼容无 .m3u8 后缀的 HLS 直链
  if (/^\s*#EXTM3U/i.test(body)) {
    registerHost(finalUrl);
    return host.finishMedia({ url: finalUrl, referer: referer || finalUrl });
  }

  const info = parsePlayerInfo(body);
  if (info && info.url && isDirectMedia(info.url)) {
    const mediaUrl = absolute(info.url, finalUrl);
    registerHost(mediaUrl);
    return host.finishMedia({ url: mediaUrl, referer: finalUrl });
  }

  const direct = findMedia(body, finalUrl);
  if (direct) {
    registerHost(direct);
    return host.finishMedia({ url: direct, referer: finalUrl });
  }

  const iframes = extractIframes(body, finalUrl);
  for (const subUrl of iframes) {
    if (subUrl === frameUrl || subUrl === finalUrl) continue;
    const subRes = resolveExternalPlayer(subUrl, finalUrl, depth + 1);
    if (subRes) return subRes;
  }
  return null;
}

function resolveViaPlayerJs(from, rawUrl, pageUrl) {
  if (!from || !/^[a-zA-Z0-9_-]+$/.test(from)) return null;
  let js = "";
  try {
    js = fetchHtml("/static/player/" + from + ".js");
  } catch (e) {
    return null;
  }
  if (!js) return null;
  const m = /src=["']((?:https?:)?\/\/[^"'<>+\s]+?(?:url=|v=|id=))["']?\s*\+/i.exec(js)
    || /["']((?:https?:)?\/\/[^"'<>+\s]+?\?(?:[^"'<>+\s]*&)?url=)["']/i.exec(js);
  if (!m) return null;
  const parserUrl = absolute(m[1], pageUrl) + encodeURIComponent(rawUrl);
  return resolveExternalPlayer(parserUrl, pageUrl, 0);
}

function resolvePlayPath(playPath) {
  let html = "";
  try {
    html = fetchHtml(playPath);
  } catch (e) {
    return null;
  }
  const pageUrl = BASE + playPath;
  const videoParam = /[?&]video=([^&"']+\.m3u8[^&"']*)/.exec(html);
  if (videoParam) {
    const u = absolute(decodeURIComponent(videoParam[1]));
    registerHost(u);
    return host.finishMedia({ url: u, referer: pageUrl });
  }
  const hg = /"url":"(\d+)\|(\d+)"/.exec(html);
  if (hg) {
    registerHost("https://huangguoai.com/");
    const resp = host.fetch({
      method: "POST", url: "https://huangguoai.com/api/videos/" + hg[1] + "/episodes/" + hg[2] + "/playback",
      headers: { "User-Agent": UA, Accept: "application/json", "Content-Type": "application/json", "X-HG-Public-JSON": "1", Referer: "https://huangguoai.com/" },
      body: "{}", timeoutMs: 20000, anyStatus: true,
    });
    const rep = JSON.parse(resp.body);
    const u = rep.data && rep.data.streams && rep.data.streams.main;
    if (u) { registerHost(u); return host.finishMedia({ url: u, referer: "https://huangguoai.com/" }); }
  }

  // 1) 优先解析 MacCMS 的 player_aaaa / player_data
  const info = parsePlayerInfo(html);
  if (info && info.url) {
    if (isDirectMedia(info.url)) {
      const mediaUrl = absolute(info.url, pageUrl);
      registerHost(mediaUrl);
      return host.finishMedia({ url: mediaUrl, referer: pageUrl });
    }
    if (/^(?:https?:)?\/\//i.test(info.url)) {
      const extRes = resolveExternalPlayer(absolute(info.url, pageUrl), pageUrl, 0);
      if (extRes) return extRes;
    }
    if (info.from) {
      const jsRes = resolveViaPlayerJs(info.from, info.url, pageUrl);
      if (jsRes) return jsRes;
    }
  }

  // 2) 直接扫描播放页里的媒体直链
  const direct = findMedia(html, pageUrl);
  if (direct) {
    registerHost(direct);
    return host.finishMedia({ url: direct, referer: pageUrl });
  }

  // 3) 依次尝试播放页内的非广告 iframe（保留完整外部域名）
  const iframes = extractIframes(html, pageUrl);
  for (const frameUrl of iframes) {
    const frameRes = resolveExternalPlayer(frameUrl, pageUrl, 0);
    if (frameRes) return frameRes;
  }
  return null;
}

function resolveMedia(task) {
  let id = "";
  if (task && task.dramaId) id = String(task.dramaId).split(":").slice(1).join(":");
  id = id.trim();
  if (!id) throw new Error(sourceName + "播放任务缺少影片 ID");

  const tried = {};
  const tryPath = function (p) {
    if (!p || tried[p]) return null;
    tried[p] = true;
    return resolvePlayPath(p);
  };

  // 1) 如果 chapterId 带了 sid-nid，优先解析对应线路
  const chap = String((task && (task.chapterId || (task.chapter && task.chapter.id))) || "");
  const cm = /(?:^|:)(\d+)-(\d+)$/.exec(chap);
  if (cm) {
    const res = tryPath("/v/" + id);
    if (res) return res;
  }

  if (task && typeof task.index === "number" && task.index >= 0) {
    const res = tryPath("/v/" + id);
    if (res) return res;
  }

  // 2) 从详情页动态获取真实可用的 sid/nid 线路，逐一尝试
  try {
    const detailHtml = fetchHtml("/v/" + encodeURIComponent(id));
    const playLinks = extractPlayPaths(detailHtml, id);
    for (const link of playLinks) {
      const res = tryPath(link.path);
      if (res) return res;
    }
  } catch (e) { /* 继续兜底 */ }

  // 3) 兜底尝试 sid/1/nid/1
  const fallback = tryPath("/index.php/vod/play/id/" + id + "/sid/1/nid/1.html");
  if (fallback) return fallback;

  throw new Error(sourceName + "未找到播放地址");
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
