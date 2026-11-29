/*
 * 沐沐积木武器库 · 上传自动抠图 + 本地属性估算（浏览器端，纯 Canvas，不需要任何密钥）
 *
 * 线上首页 index.html 和第二代上传页 preview/v2-upload.js 共用这一份。
 * - 清背景：浅色/中性背景沿用线上 removeLightBackground + cleanWeaponCutout 的规则（这里是同一套逻辑的 ImageData 版本）；
 *   深色背景（黑布、黑桌面）用同样的“从四边洪水填充”思路，只是判定条件换成“暗且接近边缘背景色”。
 * - 去暗边：从透明像素向内做 BFS 距离，只剥掉近中性（低饱和）的暗色像素，彩色深砖（深蓝/青/紫）保留。
 * - 柔边：只对靠近透明区的边缘像素做 3x3 alpha 平均，已经清掉的像素保持 0；绝不额外描边。
 * - 属性：extractWeaponMetrics / recognizeWeaponProfile / analyzeBrickWeapon 与 index.html 内联版本保持一致，
 *   只是在“抠好的透明图”上计算，背景不再被算进积木数量。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MumuAutoCutout = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  // 与 index.html 的 CUTOUT_MODES 一致。自动流程只用 smart / soft，均不描边。
  const CUTOUT_MODES = {
    smart: { threshold: .72, floor: .74, shadow: .7, alpha: 8, component: .0012, edge: .38, label: '智能工具' },
    soft: { threshold: .68, floor: .72, shadow: .68, alpha: 8, component: .0015, edge: .42, label: '保留更多' },
    balanced: { threshold: .78, floor: .88, shadow: .82, alpha: 12, component: .003, edge: .58, label: '标准' },
    clean: { threshold: .9, floor: 1.02, shadow: .94, alpha: 16, component: .006, edge: .76, label: '更干净' },
    strong: { threshold: 1.06, floor: 1.18, shadow: 1.08, alpha: 22, component: .01, edge: .95, label: '强力' }
  };
  function cutoutConfig(mode) { return CUTOUT_MODES[mode] || CUTOUT_MODES.smart; }

  function lumOf(r, g, b) { return r * .299 + g * .587 + b * .114; }
  function satOf(r, g, b) { return Math.max(r, g, b) - Math.min(r, g, b); }
  function medianValue(values) {
    if (!values.length) return 0;
    values = values.slice().sort((a, b) => a - b);
    return values[Math.floor(values.length / 2)];
  }
  function colorStatsFromSamples(samples) {
    const rs = samples.map(c => c[0]), gs = samples.map(c => c[1]), bs = samples.map(c => c[2]);
    const bg = [medianValue(rs), medianValue(gs), medianValue(bs)];
    const distances = samples.map(c => Math.hypot(c[0] - bg[0], c[1] - bg[1], c[2] - bg[2]));
    return { bg, spread: medianValue(distances), maxSpread: Math.max.apply(null, distances.concat([0])) };
  }
  function borderStats(img) {
    const data = img.data, w = img.width, h = img.height;
    const samples = [];
    const step = Math.max(1, Math.floor(Math.min(w, h) / 36));
    function pushAt(x, y) { const p = (y * w + x) * 4; samples.push([data[p], data[p + 1], data[p + 2]]); }
    for (let x = 0; x < w; x += step) { pushAt(x, 0); pushAt(x, h - 1); }
    for (let y = 0; y < h; y += step) { pushAt(0, y); pushAt(w - 1, y); }
    const stats = colorStatsFromSamples(samples);
    stats.lum = lumOf(stats.bg[0], stats.bg[1], stats.bg[2]);
    stats.sat = satOf(stats.bg[0], stats.bg[1], stats.bg[2]);
    return stats;
  }
  function localEdgeStrength(data, w, h, x, y) {
    const left = (y * w + Math.max(0, x - 1)) * 4;
    const right = (y * w + Math.min(w - 1, x + 1)) * 4;
    const up = (Math.max(0, y - 1) * w + x) * 4;
    const down = (Math.min(h - 1, y + 1) * w + x) * 4;
    return (
      Math.abs(data[left] - data[right]) + Math.abs(data[left + 1] - data[right + 1]) + Math.abs(data[left + 2] - data[right + 2]) +
      Math.abs(data[up] - data[down]) + Math.abs(data[up + 1] - data[down + 1]) + Math.abs(data[up + 2] - data[down + 2])
    ) / 2;
  }

  /* ---------- 浅色 / 中性背景：index.html removeLightBackground 的 ImageData 版本（规则不变） ---------- */
  function removeLightBackgroundData(img, mode) {
    const cfg = cutoutConfig(mode);
    const w = img.width, h = img.height, data = img.data;
    if (w < 4 || h < 4) return img;
    const stats = borderStats(img);
    const bg = stats.bg;
    const luminance = stats.lum;
    const bgSpread = stats.spread;
    const threshold = Math.max(28, Math.min(112, bgSpread * 2.15 + (luminance > 170 ? 34 : 24))) * cfg.threshold;
    const bgSat = stats.sat;
    const edgeCache = new Uint16Array(w * h);
    function edgeAt(x, y) {
      const idx = y * w + x;
      if (edgeCache[idx]) return edgeCache[idx] - 1;
      const e = localEdgeStrength(data, w, h, x, y);
      edgeCache[idx] = Math.min(65535, Math.round(e) + 1);
      return e;
    }
    function brickProtected(p, dist, bright, sat) {
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const red = r > 130 && r > g + 14 && r > b + 14;
      const yellow = r > 128 && g > 94 && b < 150 && r > b + 24 && g > b + 18;
      const blue = b > r + 12 && b > g + 2;
      const cyan = g > r + 8 && b > r + 8 && bright < 232;
      const pink = r > 138 && b > 96 && g < 180 && r > g + 10;
      const green = g > r + 10 && g > b + 6 && bright < 225;
      const brown = r > 92 && g > 48 && b < 82 && r > b + 34 && sat > 54 && bright < 150;
      const whiteBrick = bright > 180 && sat < 24 && dist > threshold * .7;
      const darkBrick = bright < 92 && dist > threshold * .22;
      return (max - min > 18 && (red || yellow || blue || cyan || pink || green || brown)) || whiteBrick || darkBrick;
    }
    const visited = new Uint8Array(w * h);
    const queue = [];
    function pixelScore(p) {
      const dist = Math.hypot(data[p] - bg[0], data[p + 1] - bg[1], data[p + 2] - bg[2]);
      const bright = lumOf(data[p], data[p + 1], data[p + 2]);
      const sat = satOf(data[p], data[p + 1], data[p + 2]);
      const x = (p / 4) % w, y = Math.floor((p / 4) / w);
      const edge = edgeAt(x, y);
      const protectedBrick = brickProtected(p, dist, bright, sat) || (edge > 54 && (sat > 28 || dist > threshold * .75));
      const bgLum = luminance;
      const chromaDist = Math.hypot((data[p] - bright) - (bg[0] - bgLum), (data[p + 1] - bright) - (bg[1] - bgLum), (data[p + 2] - bright) - (bg[2] - bgLum));
      const warmFloor = (data[p] > data[p + 2] + 10 && data[p + 1] > data[p + 2] + 4 && sat < 44 && bright > 88);
      const paleBackground = bright > 176 && sat < 34;
      const softShadow = bright > 42 && bright < luminance - 8 && sat < 38 && chromaDist < threshold * .62;
      const grayFloor = bgSat < 46 && sat < 38 && bright > 72 && chromaDist < threshold * .68;
      const sameSurface = sat < 46 && chromaDist < threshold * .62 && edge < 86;
      const smoothBackground = edge < 72 && sat < 50;
      const bgLike = !protectedBrick && smoothBackground && (dist < threshold || sameSurface || (luminance > 165 && paleBackground && chromaDist < threshold * .72) || (bgSat < 58 && warmFloor && chromaDist < threshold * cfg.floor) || grayFloor || softShadow);
      return { dist, bright, sat, bgLike, paleBackground, warmFloor, softShadow, grayFloor, protectedBrick, edge, chromaDist, sameSurface };
    }
    function maybePush(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      if (pixelScore(idx * 4).bgLike) { visited[idx] = 1; queue.push(idx); }
    }
    for (let x = 0; x < w; x++) { maybePush(x, 0); maybePush(x, h - 1); }
    for (let y = 0; y < h; y++) { maybePush(0, y); maybePush(w - 1, y); }
    for (let qi = 0; qi < queue.length; qi++) {
      const idx = queue[qi], x = idx % w, y = (idx - x) / w;
      maybePush(x + 1, y); maybePush(x - 1, y); maybePush(x, y + 1); maybePush(x, y - 1);
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x, p = idx * 4;
        if (visited[idx]) { data[p + 3] = 0; continue; }
        const score = pixelScore(p);
        let edge = 0;
        for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) {
          const nx = x + xx, ny = y + yy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && visited[ny * w + nx]) edge++;
        }
        if (score.protectedBrick) continue;
        // 线上版这里会把整张图里所有“浅且低饱和”的像素清空，白色/米色积木会被打出洞。
        // 自动流程只清：贴着背景的、或颜色本身接近背景色的像素（封闭的背景空洞仍能清掉）。
        const nearBg = edge > 0 || score.dist < threshold * 1.25;
        if (nearBg && (score.sameSurface || (score.sat < 54 && score.bright > 58) || (score.sat < 64 && score.bright > 78 && score.chromaDist < threshold * 1.18))) { data[p + 3] = 0; continue; }
        if (score.dist < threshold * .58 && score.sat < 22 && score.edge < 24) data[p + 3] = Math.min(data[p + 3], Math.round(110 / cfg.edge));
        if (score.paleBackground && edge > 1 && score.edge < 28) data[p + 3] = Math.min(data[p + 3], Math.round(130 / cfg.edge));
        if (score.warmFloor && score.dist < threshold * cfg.floor && edge > 0 && score.edge < 24) data[p + 3] = Math.min(data[p + 3], Math.round(150 / cfg.edge));
        if ((score.softShadow || score.grayFloor) && edge > 0 && score.edge < 26) data[p + 3] = Math.min(data[p + 3], Math.round(148 / cfg.edge));
        if (edge > 0) data[p + 3] = Math.min(data[p + 3], Math.max(110, 255 - Math.round(edge * 20 * cfg.edge)));
      }
    }
    return img;
  }

  /* ---------- 深色背景（黑布/黑桌面）：从四边洪水填充“暗、低饱和、接近背景色”的像素 ---------- */
  function removeDarkBackgroundData(img, stats) {
    const w = img.width, h = img.height, data = img.data;
    const bg = stats.bg;
    const bgLum = stats.lum;
    const tol = Math.max(30, Math.min(70, stats.spread * 2.4 + 26));
    const lumCap = Math.max(48, Math.min(96, bgLum + tol));
    const visited = new Uint8Array(w * h);
    const queue = [];
    function bgLike(idx) {
      const p = idx * 4, r = data[p], g = data[p + 1], b = data[p + 2];
      const L = lumOf(r, g, b), S = satOf(r, g, b);
      if (L > lumCap) return false;
      const dist = Math.hypot(r - bg[0], g - bg[1], b - bg[2]);
      // 彩色深砖（深蓝、深紫、深青）饱和度高，不当背景
      if (S > 46 && L > 18) return false;
      return dist < tol * 1.35 || (L < 30 && S < 30);
    }
    function push(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      if (bgLike(idx)) { visited[idx] = 1; queue.push(idx); }
    }
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    for (let qi = 0; qi < queue.length; qi++) {
      const idx = queue[qi], x = idx % w, y = (idx - x) / w;
      push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
    }
    for (let i = 0; i < w * h; i++) if (visited[i]) data[i * 4 + 3] = 0;
    return img;
  }

  /* ---------- 只保留主体附近的连通块（index.html cleanWeaponCutout 的后半段） ---------- */
  function keepMainComponentsData(img, mode) {
    const cfg = cutoutConfig(mode);
    const w = img.width, h = img.height, data = img.data;
    const keep = new Uint8Array(w * h);
    let totalSolid = 0;
    for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > cfg.alpha) { keep[i] = 1; totalSolid++; }
    const visited = new Uint8Array(w * h);
    const components = [];
    for (let i = 0; i < w * h; i++) {
      if (!keep[i] || visited[i]) continue;
      const queue = [i];
      visited[i] = 1;
      let count = 0, minX = w, minY = h, maxX = 0, maxY = 0;
      for (let qi = 0; qi < queue.length; qi++) {
        const idx = queue[qi], x = idx % w, y = (idx - x) / w;
        count++;
        if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y;
        const nb = [idx - 1, idx + 1, idx - w, idx + w];
        for (const ni of nb) {
          if (ni < 0 || ni >= w * h || visited[ni] || !keep[ni]) continue;
          if (Math.abs((ni % w) - x) > 1) continue;
          visited[ni] = 1;
          queue.push(ni);
        }
      }
      components.push({ count, minX, minY, maxX, maxY, seed: i });
    }
    components.sort((a, b) => b.count - a.count);
    const largest = components[0] ? components[0].count : 0;
    const main = components[0] || { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1, count: 0 };
    const centerX = (main.minX + main.maxX) / 2, centerY = (main.minY + main.maxY) / 2;
    const kept = components.filter((c, idx) => {
      if (idx === 0) return true;
      const area = (c.maxX - c.minX + 1) * (c.maxY - c.minY + 1);
      const cx = (c.minX + c.maxX) / 2, cy = (c.minY + c.maxY) / 2;
      const nearMain = cx >= main.minX - w * .16 && cx <= main.maxX + w * .16 && cy >= main.minY - h * .16 && cy <= main.maxY + h * .16;
      const notTiny = c.count > Math.max(6, largest * cfg.component);
      const meaningfulShape = area > Math.max(18, w * h * .00004) && c.count > Math.max(4, totalSolid * .00025);
      const central = Math.hypot(cx - centerX, cy - centerY) < Math.max(w, h) * .52;
      return notTiny || (nearMain && meaningfulShape) || (central && c.count > 6);
    });
    // 按连通块真正的像素填 mask（不是包围盒），避免把盒子里别的碎屑一起留下
    const mask = new Uint8Array(w * h);
    const seen = new Uint8Array(w * h);
    kept.forEach(c => {
      const q = [c.seed]; seen[c.seed] = 1;
      for (let qi = 0; qi < q.length; qi++) {
        const idx = q[qi], x = idx % w;
        mask[idx] = 1;
        const nb = [idx - 1, idx + 1, idx - w, idx + w];
        for (const ni of nb) {
          if (ni < 0 || ni >= w * h || seen[ni] || !keep[ni]) continue;
          if (Math.abs((ni % w) - x) > 1) continue;
          seen[ni] = 1; q.push(ni);
        }
      }
    });
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      if (!mask[i]) { data[p + 3] = 0; continue; }
      let solidAround = 0;
      const x = i % w, y = (i - x) / w;
      for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) {
        const nx = x + xx, ny = y + yy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && mask[ny * w + nx]) solidAround++;
      }
      if (solidAround < 2) data[p + 3] = Math.min(data[p + 3], Math.round(170 / cfg.edge));
      const r = data[p], g = data[p + 1], b = data[p + 2];
      if (lumOf(r, g, b) > 216 && satOf(r, g, b) < 20 && solidAround < 7) data[p + 3] = Math.min(data[p + 3], Math.round(110 / cfg.edge));
    }
    return img;
  }

  /* ---------- 去掉近中性暗色边缘光晕（不碰彩色深砖） ---------- */
  function removeDarkHaloData(img, opts) {
    opts = opts || {};
    const w = img.width, h = img.height, data = img.data;
    const maxDist = opts.maxDist || 8;
    const strong = !!opts.darkBackground; // 深色背景时，暗边更可能是背景残留，阈值放宽一点
    const N = w * h;
    const dist = new Uint8Array(N).fill(255);
    const removed = new Uint8Array(N);
    const queue = [];
    for (let i = 0; i < N; i++) if (data[i * 4 + 3] < 12) { dist[i] = 0; queue.push(i); }
    function haloCandidate(i, d) {
      const p = i * 4, r = data[p], g = data[p + 1], b = data[p + 2];
      const L = lumOf(r, g, b), S = satOf(r, g, b);
      if (S > 42) return false; // 彩色积木（包括暗蓝、暗青）保留
      if (d <= 6 && L < (strong ? 46 : 30)) return true;
      if (d <= 7 && L < (strong ? 34 : 22) && S < 36) return true;
      if (d <= maxDist && L < (strong ? 24 : 16) && S < 30) return true;
      return false;
    }
    // BFS 只沿着“候选暗像素”往里走，因此只会剥掉贴着透明区的连续暗圈
    for (let qi = 0; qi < queue.length; qi++) {
      const idx = queue[qi], x = idx % w, y = (idx - x) / w;
      const d = dist[idx] + 1;
      if (d > maxDist) continue;
      const nb = [x > 0 ? idx - 1 : -1, x < w - 1 ? idx + 1 : -1, y > 0 ? idx - w : -1, y < h - 1 ? idx + w : -1];
      for (const ni of nb) {
        if (ni < 0 || dist[ni] <= d) continue;
        if (!haloCandidate(ni, d)) continue;
        dist[ni] = d;
        removed[ni] = 1;
        queue.push(ni);
      }
    }
    let count = 0;
    for (let i = 0; i < N; i++) if (removed[i]) { data[i * 4 + 3] = 0; count++; }
    return count;
  }

  /* ---------- 浅色背景：剥掉贴着轮廓的灰色投影/台面残边（同色相、平滑、低饱和） ---------- */
  function removeShadowHaloData(img, stats, opts) {
    opts = opts || {};
    const w = img.width, h = img.height, data = img.data;
    const maxDist = opts.maxDist || 18;
    const bg = stats.bg, bgLum = stats.lum;
    const bgChroma = [bg[0] - bgLum, bg[1] - bgLum, bg[2] - bgLum];
    const N = w * h;
    const dist = new Uint8Array(N).fill(255);
    const removed = new Uint8Array(N);
    const queue = [];
    for (let i = 0; i < N; i++) if (data[i * 4 + 3] < 12) { dist[i] = 0; queue.push(i); }
    function candidate(i) {
      const p = i * 4, r = data[p], g = data[p + 1], b = data[p + 2];
      const L = lumOf(r, g, b), S = satOf(r, g, b);
      if (S > 34 || L < 40 || L > bgLum - 8) return false; // 投影比台面暗；比台面亮的多半是白色积木，不碰
      const chroma = Math.hypot(r - L - bgChroma[0], g - L - bgChroma[1], b - L - bgChroma[2]);
      if (chroma > 16) return false;
      const x = i % w, y = (i - x) / w;
      return localEdgeStrength(data, w, h, x, y) < 26; // 投影很平滑；积木有凸点和缝，边缘强度高
    }
    for (let qi = 0; qi < queue.length; qi++) {
      const idx = queue[qi], x = idx % w, y = (idx - x) / w;
      const d = dist[idx] + 1;
      if (d > maxDist) continue;
      const nb = [x > 0 ? idx - 1 : -1, x < w - 1 ? idx + 1 : -1, y > 0 ? idx - w : -1, y < h - 1 ? idx + w : -1];
      for (const ni of nb) {
        if (ni < 0 || dist[ni] <= d) continue;
        if (!candidate(ni)) continue;
        dist[ni] = d; removed[ni] = 1; queue.push(ni);
      }
    }
    let count = 0;
    for (let i = 0; i < N; i++) if (removed[i]) { data[i * 4 + 3] = 0; count++; }
    return count;
  }

  /* ---------- 边缘轻微柔化：只动靠近透明区的像素，已清掉的保持 0 ---------- */
  function featherEdgeData(img, radius) {
    const w = img.width, h = img.height, data = img.data;
    const N = w * h;
    const a = new Uint8Array(N);
    for (let i = 0; i < N; i++) a[i] = data[i * 4 + 3];
    const r = radius || 1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (a[i] === 0) continue;
        let near = false, sum = 0, cnt = 0;
        for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
          const nx = x + xx, ny = y + yy;
          const v = (nx < 0 || ny < 0 || nx >= w || ny >= h) ? 0 : a[ny * w + nx];
          if (v < 12) near = true;
          const wt = (xx === 0 && yy === 0) ? 4 : (xx === 0 || yy === 0) ? 2 : 1;
          sum += v * wt; cnt += wt;
        }
        if (near) data[i * 4 + 3] = Math.min(a[i], Math.round(sum / cnt));
      }
    }
    return img;
  }

  /* ---------- 半透明边缘去污：把被背景染暗/染白的边缘像素颜色向内部颜色靠 ---------- */
  function decontaminateEdgeData(img, stats) {
    const w = img.width, h = img.height, data = img.data;
    const bg = stats.bg;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x, p = i * 4, A = data[p + 3];
        if (A === 0 || A >= 250) continue;
        const alpha = A / 255;
        // 估算前景色：(观察色 - (1-α)·背景色) / α，结果截断到 0..255
        for (let c = 0; c < 3; c++) {
          const fg = (data[p + c] - (1 - alpha) * bg[c]) / Math.max(.35, alpha);
          data[p + c] = Math.max(0, Math.min(255, Math.round(fg)));
        }
      }
    }
    return img;
  }

  function alphaCoverage(img) {
    const data = img.data, N = img.width * img.height;
    let solid = 0, minX = img.width, minY = img.height, maxX = -1, maxY = -1;
    for (let i = 0; i < N; i++) {
      if (data[i * 4 + 3] > 18) {
        solid++;
        const x = i % img.width, y = (i - x) / img.width;
        if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y;
      }
    }
    return { solid, ratio: solid / Math.max(1, N), minX, minY, maxX, maxY };
  }

  function trimBox(img, cov) {
    const w = img.width, h = img.height;
    if (cov.maxX < 0) return { x: 0, y: 0, w, h };
    const pad = Math.round(Math.min(w, h) * .04);
    const minX = Math.max(0, cov.minX - pad), minY = Math.max(0, cov.minY - pad);
    const maxX = Math.min(w - 1, cov.maxX + pad), maxY = Math.min(h - 1, cov.maxY + pad);
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  /**
   * 纯数据版自动抠图（Node 测试也能直接跑）。会就地修改 img.data 的 alpha（和边缘颜色）。
   * 返回 { ok, bgKind, mode, coverage, haloRemoved, box, reason }
   */
  function autoCutoutData(img, opts) {
    opts = opts || {};
    const stats = borderStats(img);
    const darkBackground = stats.lum < 80;
    const mode = opts.mode || 'smart';
    if (darkBackground) removeDarkBackgroundData(img, stats);
    else removeLightBackgroundData(img, mode);
    keepMainComponentsData(img, mode);
    const shadowRemoved = darkBackground ? 0 : removeShadowHaloData(img, stats);
    const haloRemoved = removeDarkHaloData(img, { darkBackground });
    // 剥掉暗边后可能留下孤立碎屑，再清一次
    keepMainComponentsData(img, mode);
    featherEdgeData(img, 1);
    if (darkBackground) decontaminateEdgeData(img, stats);
    const coverage = alphaCoverage(img);
    let ok = true, reason = '';
    if (coverage.ratio < .012) { ok = false; reason = 'too_small'; }
    else if (coverage.ratio > .9) { ok = false; reason = 'background_not_removed'; }
    return {
      ok, reason,
      bgKind: darkBackground ? 'dark' : 'light',
      background: stats.bg.slice(),
      mode,
      coverage: Number(coverage.ratio.toFixed(4)),
      haloRemoved,
      shadowRemoved,
      box: trimBox(img, coverage)
    };
  }

  /* ---------- 属性：与 index.html 内联版本一致 ---------- */
  function weaponKeywordScores(file) {
    const name = ((file && file.name) || '').toLowerCase();
    const scores = { sword: 0, gun: 0, spear: 0 };
    if (/枪|炮|弩|gun|blaster|rifle|pistol|cannon|crossbow/.test(name)) scores.gun += 3;
    if (/矛|长柄|戟|三叉|spear|pole|staff|halberd|lance|trident/.test(name)) scores.spear += 3;
    if (/剑|刀|刃|光剑|sword|blade|katana|saber|keyblade/.test(name)) scores.sword += 3;
    return scores;
  }
  function extractWeaponMetricsData(imgData) {
    const w = imgData.width, h = imgData.height, img = imgData.data;
    const step = Math.max(1, Math.floor(Math.min(w, h) / 150));
    let solid = 0, minX = w, minY = h, maxX = -1, maxY = -1, sumX = 0, sumY = 0;
    const colors = new Map();
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const p = (y * w + x) * 4, a = img[p + 3];
        if (a < 42) continue;
        solid++; sumX += x; sumY += y;
        if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y;
        const r = Math.round(img[p] / 36) * 36, g = Math.round(img[p + 1] / 36) * 36, b = Math.round(img[p + 2] / 36) * 36;
        colors.set(r + ',' + g + ',' + b, (colors.get(r + ',' + g + ',' + b) || 0) + 1);
      }
    }
    if (!solid) return { empty: true, boxW: w, boxH: h, aspect: w / Math.max(1, h), fill: 0, longShape: 1, colorCount: 0, centerOffsetX: 0, centerOffsetY: 0, endMassSkew: 0, crossMass: 0, symmetry: .5, solid: 0, step };
    const boxW = Math.max(1, maxX - minX + 1), boxH = Math.max(1, maxY - minY + 1);
    const aspect = boxW / boxH;
    const longShape = Math.max(boxW, boxH) / Math.max(1, Math.min(boxW, boxH));
    const sampledBox = Math.max(1, (boxW / step) * (boxH / step));
    const fill = Math.max(0, Math.min(1, solid / sampledBox));
    const centerX = (sumX / solid - minX) / boxW;
    const centerY = (sumY / solid - minY) / boxH;
    let start = 0, end = 0, mid = 0, wideBand = 0;
    const horizontal = aspect >= 1;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const p = (y * w + x) * 4;
        if (img[p + 3] < 42 || x < minX || x > maxX || y < minY || y > maxY) continue;
        const nx = (x - minX) / boxW, ny = (y - minY) / boxH;
        const longPos = horizontal ? nx : ny;
        const shortPos = horizontal ? ny : nx;
        if (longPos < .25) start++;
        if (longPos > .75) end++;
        if (longPos > .36 && longPos < .64) mid++;
        if (shortPos > .22 && shortPos < .78) wideBand++;
      }
    }
    const endTotal = Math.max(1, start + end);
    const endMassSkew = Math.abs(start - end) / endTotal;
    const symmetry = Math.max(0, Math.min(1, 1 - endMassSkew));
    const crossMass = mid / Math.max(1, solid);
    // 颜色层次只数占比 ≥0.6% 的颜色桶：抠好的图边缘有半透明过渡、JPEG 也有杂色，全算会让每件都顶到 18
    let colorCount = 0;
    colors.forEach(v => { if (v >= Math.max(2, solid * .006)) colorCount++; });
    return { empty: false, boxW, boxH, aspect, fill, longShape, colorCount: Math.min(18, colorCount || 1), centerOffsetX: Math.abs(centerX - .5), centerOffsetY: Math.abs(centerY - .5), endMassSkew, crossMass, symmetry, solid, step, canvasW: w, canvasH: h, wideBand: wideBand / Math.max(1, solid) };
  }
  function recognizeWeaponProfileFromMetrics(file, metrics) {
    const scores = weaponKeywordScores(file);
    const a = metrics.aspect || 1;
    const longShape = metrics.longShape || 1;
    if (a > 1.45) scores.gun += 1.1;
    if (a > 2.3) scores.gun += .8;
    if (a < .7) scores.spear += 1.2;
    if (a < .45) scores.spear += .9;
    if (longShape > 2.1) { scores.sword += .55; scores.spear += .45; }
    if (longShape > 3.1 && metrics.fill < .42) scores.spear += 1.1;
    if (metrics.centerOffsetX > .1 && a > 1.15) scores.gun += .85;
    if (metrics.endMassSkew > .2 && a > 1.12) scores.gun += 1.25;
    if (metrics.symmetry > .72 && longShape > 1.45) scores.sword += 1.05;
    if (metrics.crossMass > .2 && metrics.crossMass < .55) scores.sword += .75;
    if (a >= .55 && a <= 1.65) scores.sword += .8;
    if (metrics.fill > .5 && a > 1.2 && a < 2.2) scores.gun += .35;
    const entries = Object.entries(scores).sort((x, y) => y[1] - x[1]);
    const type = entries[0][0];
    const best = entries[0][1], second = entries[1][1];
    const confidence = Math.max(54, Math.min(96, Math.round(58 + (best - second) * 12 + Math.min(16, longShape * 2) + Math.min(8, metrics.colorCount))));
    const shape = longShape > 3 ? '超长轮廓' : a > 1.5 ? '横向武器' : a < .7 ? '竖向武器' : '均衡轮廓';
    return { type, confidence, scores, metrics, shape };
  }
  function rarityKey(pieceCount, aiPower, complexity, confidence) {
    // 与首页 weaponRarityInfo 的自动分档相同（首页会直接用它自己的 weaponRarityInfo）
    const score = Math.round(aiPower * .58 + pieceCount * .34 + (complexity || 0) * 4 + (confidence || 70) * .18);
    return score >= 250 ? 'SSR' : score >= 190 ? 'SR' : score >= 135 ? 'R' : 'N';
  }
  function analyzeBrickWeaponFromMetrics(metrics, type, profile, rarityFn) {
    const approxPixels = metrics.solid * metrics.step * metrics.step;
    let pieceCount = Math.round(Math.max(8, approxPixels / 1300 + metrics.colorCount * 2.8 + metrics.longShape * 4.5 + metrics.fill * 18));
    pieceCount = Math.max(8, Math.min(260, pieceCount));
    const complexity = Math.max(1, Math.min(10, Math.round(metrics.colorCount * .5 + metrics.longShape * .85 + metrics.fill * 4 + metrics.endMassSkew * 2)));
    const balance = Math.max(1, Math.min(10, Math.round(metrics.symmetry * 5 + (1 - Math.min(1, metrics.centerOffsetX * 2)) * 3 + (1 - Math.min(1, metrics.centerOffsetY * 2)) * 2)));
    const typeBonus = type === 'spear' ? 10 : type === 'gun' ? 14 : 12;
    const confidence = (profile && profile.confidence) || 70;
    const aiPower = Math.max(60, Math.min(320, Math.round(68 + pieceCount * 1.18 + complexity * 6 + balance * 3.5 + typeBonus + confidence * .18)));
    const defense = Math.max(45, Math.min(170, Math.round(56 + pieceCount * .38 + (type === 'spear' ? 24 : type === 'sword' ? 18 : 10) + metrics.fill * 28 + balance * 2)));
    const crit = Math.max(.06, Math.min(.38, (.065 + complexity * .012 + (type === 'gun' ? .085 : type === 'sword' ? .055 : .04) + confidence * .00035)));
    const rarity = typeof rarityFn === 'function'
      ? rarityFn({ pieceCount, aiPower, analysis: { complexity, confidence } })
      : rarityKey(pieceCount, aiPower, complexity, confidence);
    const tags = [
      'AI估算：约 ' + pieceCount + ' 颗积木',
      '收藏等级 ' + rarity,
      '识别置信度 ' + confidence + '%',
      '轮廓：' + ((profile && profile.shape) || '积木武器'),
      '颜色层次 ' + metrics.colorCount,
      '复杂度 ' + complexity + '/10',
      '平衡 ' + balance + '/10'
    ];
    return { pieceCount, aiPower, defense, crit: Number(crit.toFixed(2)), complexity, balance, colorCount: metrics.colorCount, confidence, shape: (profile && profile.shape) || '', scores: (profile && profile.scores) || {}, metrics, tags, rarity };
  }

  /* ---------- 浏览器 Canvas 包装 ---------- */
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w); c.height = Math.max(1, h);
    return c;
  }
  function encodeCutout(canvas) {
    let url = '';
    try { url = canvas.toDataURL('image/webp', .92); } catch (e) { url = ''; }
    // Safari 旧版不支持 webp 编码会退回 PNG（也带透明），都可以
    if (!/^data:image\/(webp|png)/.test(url)) url = canvas.toDataURL('image/png');
    const mime = (url.match(/^data:([^;]+);/) || [])[1] || 'image/png';
    return { dataUrl: url, mime, ext: mime === 'image/webp' ? 'webp' : 'png' };
  }
  /**
   * 浏览器入口：传入已经缩放好的照片 canvas（不会被修改），返回透明抠图 canvas + dataUrl。
   */
  function autoCutoutCanvas(sourceCanvas, opts) {
    const w = sourceCanvas.width, h = sourceCanvas.height;
    const work = makeCanvas(w, h);
    const ctx = work.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(sourceCanvas, 0, 0);
    const img = ctx.getImageData(0, 0, w, h);
    const report = autoCutoutData(img, opts);
    ctx.putImageData(img, 0, 0);
    const b = report.box;
    const out = makeCanvas(b.w, b.h);
    out.getContext('2d').drawImage(work, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    const enc = encodeCutout(out);
    return { canvas: out, dataUrl: enc.dataUrl, mime: enc.mime, ext: enc.ext, report };
  }
  function analyzeCanvas(canvas, file, typeOverride, rarityFn) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const metrics = extractWeaponMetricsData(data);
    const profile = recognizeWeaponProfileFromMetrics(file, metrics);
    const type = typeOverride || profile.type;
    const analysis = analyzeBrickWeaponFromMetrics(metrics, type, profile, rarityFn);
    return { profile, type, analysis };
  }
  function loadFileToCanvas(file, maxSide) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.onload = () => {
        const im = new Image();
        im.onerror = () => reject(new Error('图片无法识别'));
        im.onload = () => {
          const max = maxSide || 900, scale = Math.min(1, max / Math.max(im.width, im.height));
          const c = makeCanvas(Math.round(im.width * scale), Math.round(im.height * scale));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          resolve({ canvas: c, width: im.width, height: im.height, originalDataUrl: c.toDataURL('image/webp', .86) });
        };
        im.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  return {
    CUTOUT_MODES,
    borderStats,
    removeLightBackgroundData,
    removeDarkBackgroundData,
    keepMainComponentsData,
    removeDarkHaloData,
    removeShadowHaloData,
    featherEdgeData,
    decontaminateEdgeData,
    autoCutoutData,
    extractWeaponMetricsData,
    recognizeWeaponProfileFromMetrics,
    analyzeBrickWeaponFromMetrics,
    autoCutoutCanvas,
    analyzeCanvas,
    loadFileToCanvas,
    encodeCutout
  };
});
