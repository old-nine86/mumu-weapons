const SAVE_KEY = 'mumuSandboxPhase1';
const canvas = document.querySelector('#world');
const ctx = canvas.getContext('2d');
const W = 720;
const H = 190;
const T = 24;
const SW = 960;
const SH = 540;
canvas.width = SW;
canvas.height = SH;
const lightCanvas = document.createElement('canvas');
lightCanvas.width = SW;
lightCanvas.height = SH;
const lightCtx = lightCanvas.getContext('2d');

const characterRoster = [
  ['炎之统帅','ENTJ','指挥官','#c0392b','#e74c3c','#ff6b35','sword'],
  ['暗影军师','INTJ','建筑师','#2c3e50','#34495e','#7f8c8d','sword'],
  ['机械奇才','INTP','逻辑学家','#2980b9','#3498db','#1abc9c','gun'],
  ['诡雷策士','ENTP','辩论家','#8e44ad','#9b59b6','#e67e22','gun'],
  ['辉光导师','ENFJ','主人公','#27ae60','#2ecc71','#f1c40f','sword'],
  ['月影先知','INFJ','提倡者','#1a5276','#2980b9','#d4af37','spear'],
  ['光之咏者','INFP','调停者','#e8da5e','#f1c40f','#e74c3c','spear'],
  ['星火游侠','ENFP','竞选者','#d35400','#e67e22','#f39c12','gun'],
  ['检查员','ISTJ','检查员','#1e3a5f','#3d5a80','#5aa7ff','sword'],
  ['坚盾卫士','ISFJ','守卫者','#5b6c5d','#7d9b7e','#c9a96e','spear'],
  ['钢铁督军','ESTJ','总经理','#4a4a4a','#6e6e6e','#c0392b','gun'],
  ['暖心护使','ESFJ','执政官','#e67e73','#f5a9a0','#d4af37','spear'],
  ['孤狼猎手','ISTP','鉴赏家','#3d3d3d','#555','#e74c3c','gun'],
  ['绯焰艺者','ISFP','探险家','#c0392b','#e74c3c','#f39c12','sword'],
  ['雷霆先锋','ESTP','企业家','#d4ac0d','#f1c40f','#e67e22','gun'],
  ['烈阳舞者','ESFP','表演者','#e67e22','#f39c12','#d35400','sword']
].map(([name, mbti, title, primary, secondary, accent, weaponPref]) => ({
  name, mbti, title, primary, secondary, accent, weaponPref,
  avatar: `../assets/characters/${mbti.toLowerCase()}-avatar.webp`
}));
const officialWeapons = [
  ['键刃黄金圣剑','sword'], ['大十字剑','sword'], ['三叉戟','spear'], ['菱形光刃','sword'],
  ['突击步枪','gun'], ['核子武器','gun'], ['闪电长矛','spear'], ['暗影之刃','sword'],
  ['等离子炮','gun'], ['彩虹光剑','sword'], ['机关弩','gun']
].map(([name, type], i) => ({ id: `weapon${i + 1}`, name, type,
  src: `../assets/weapon-showcases/weapon-${String(i + 1).padStart(2, '0')}.webp` }));
const showcaseImages = officialWeapons.map(weapon => {
  const image = new Image();
  image.fetchPriority = 'high';
  image.src = weapon.src;
  return image;
});
const showcaseThumbs = officialWeapons.map(() => null);

function cameraY() {
  // Player min y is h/2. An unclamped camera shows empty sky above tile 0.
  return Math.max(player.y, SH / 2);
}

function applyTridentThumb(image, thumb) {
  if (!image.naturalWidth) return;
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = 168;
  canvas.height = 168;
  canvas.getContext('2d').drawImage(image, 0, 0, side, side, 0, 0, 168, 168);
  thumb.src = canvas.toDataURL('image/png');
}

function showcaseDisplay(index) {
  const image = showcaseImages[index];
  // weapon-03 三叉戟 is 576x1856 RGB. object-fit contain in the 84x76 / 34x31
  // cells turns the full frame into a thin bar. Show a top-square crop of the
  // existing webp (戟头) instead of replacing the file or changing object-fit.
  if (index === 2) {
    if (!showcaseThumbs[2]) {
      const thumb = new Image();
      thumb.alt = officialWeapons[2].name;
      // Transparent pixel so an unloaded img does not show a broken-image icon.
      thumb.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
      showcaseThumbs[2] = thumb;
      const onReady = () => {
        applyTridentThumb(image, thumb);
        if (document.querySelector('#arsenal')?.dataset.built) refresh();
      };
      if (image.complete && image.naturalWidth) onReady();
      else image.addEventListener('load', onReady);
    }
    return showcaseThumbs[2];
  }
  if (!image.alt) image.alt = officialWeapons[index].name;
  return image;
}

const artBase = 'sandbox-phase1/art/cropped/';
const artImages = {};
const actionFrames = {
  entj: {
    walk: ['char-entj-walk-right-01.png', 'char-entj-walk-right-02.png', 'char-entj-walk-right-03.png', 'char-entj-walk-right-04.png'],
    jump: ['char-entj-jump-right-01-v3.png', 'char-entj-jump-right-02.png'],
    swing: ['char-entj-swing-right-01-v2.png', 'char-entj-swing-right-02.png', 'char-entj-swing-right-03-v2.png']
  },
  intj: {
    walk: ['char-intj-walk-right-01-v2.png', 'char-intj-walk-right-02.png', 'char-intj-walk-right-03-v2.png', 'char-intj-walk-right-04.png'],
    jump: ['char-intj-jump-right-01-v7.png', 'char-intj-jump-right-02-v3.png'],
    swing: ['char-intj-swing-right-01.png', 'char-intj-swing-right-02-v2.png', 'char-intj-swing-right-03.png']
  },
  intp: {
    walk: ['char-intp-walk-right-01.png', 'char-intp-walk-right-02.png', 'char-intp-walk-right-03.png', 'char-intp-walk-right-04.png'],
    jump: ['char-intp-jump-right-01.png', 'char-intp-jump-right-02-v3.png'],
    swing: ['char-intp-swing-right-01.png', 'char-intp-swing-right-02.png', 'char-intp-swing-right-03.png']
  },
  entp: {
    walk: ['char-entp-walk-right-01.png', 'char-entp-walk-right-02.png', 'char-entp-walk-right-03.png', 'char-entp-walk-right-04.png'],
    jump: ['char-entp-jump-right-01-v3.png', 'char-entp-jump-right-02.png'],
    swing: ['char-entp-swing-right-01.png', 'char-entp-swing-right-02-v2.png', 'char-entp-swing-right-03.png']
  },
  enfj: {
    walk: ['char-enfj-walk-right-01.png', 'char-enfj-walk-right-02-v2.png', 'char-enfj-walk-right-03.png', 'char-enfj-walk-right-04.png'],
    jump: ['char-enfj-jump-right-01.png', 'char-enfj-jump-right-02-v5.png'],
    swing: ['char-enfj-swing-right-01.png', 'char-enfj-swing-right-02.png', 'char-enfj-swing-right-03-v2.png']
  },
  infj: {
    walk: ['char-infj-walk-right-01.png', 'char-infj-walk-right-02.png', 'char-infj-walk-right-03.png', 'char-infj-walk-right-04.png'],
    jump: ['char-infj-jump-right-01.png', 'char-infj-jump-right-02.png'],
    swing: ['char-infj-swing-right-01.png', 'char-infj-swing-right-02-v2.png', 'char-infj-swing-right-03.png']
  },
  infp: {
    walk: ['char-infp-walk-right-01-v11.png', 'char-infp-walk-right-02-v8.png', 'char-infp-walk-right-03.png', 'char-infp-walk-right-04-v10.png'],
    jump: ['char-infp-jump-right-01.png', 'char-infp-jump-right-02.png'],
    swing: ['char-infp-swing-right-01.png', 'char-infp-swing-right-02-v10.png', 'char-infp-swing-right-03.png']
  }
};
let actionAnimTime = 0;
for (const mbti of [
  'entj', 'intj', 'intp', 'enfp',
  'entp', 'enfj', 'infj', 'infp', 'istj', 'isfj', 'estj', 'esfj', 'istp', 'isfp', 'estp', 'esfp'
]) {
  const image = new Image();
  const version = ['entj', 'intj', 'intp', 'enfp', 'istj'].includes(mbti) ? '-v2' : '';
  image.src = `${artBase}char-${mbti}-idle-right${version}.png`;
  artImages[`char-${mbti}`] = image;
}
for (const [mbti, actions] of Object.entries(actionFrames)) {
  for (const [action, paths] of Object.entries(actions)) {
    artImages[`char-${mbti}-${action}`] = paths.map(path => {
      const image = new Image();
      image.src = artBase + path;
      return image;
    });
  }
}
for (const [key, path] of Object.entries({
  grass: 'terrain-01.png', dirt: 'terrain-02.png', stone: 'terrain-03.png', wood: 'terrain-05.png',
  platform: 'terrain-06.png', copper: 'terrain-07.png', crystal: 'terrain-08.png', brick: 'terrain-09.png',
  grassblob: 'grassblob-side.png', mudbug: 'mudbug-side.png', caveblob: 'caveblob-side.png', boss: 'prismshelled-side.png'
})) {
  const image = new Image(); image.src = artBase + path; artImages[key] = image;
}
for (const [key, path] of Object.entries({ wallDirt: 'wall-dirt.png', wallStone: 'wall-stone.png' })) {
  const image = new Image(); image.src = artBase + path; artImages[key] = image;
}
const heldWeaponImages = officialWeapons.map((_, i) => {
  const image = new Image();
  image.src = `sandbox-phase1/art/cropped/weapon-${String(i + 1).padStart(2, '0')}-held.png`;
  return image;
});

const defs = {
  grass: { name: '草土块', color: '#72a94f', hard: 0.35, drop: 'dirt' },
  dirt: { name: '泥土块', color: '#93613f', hard: 0.42, drop: 'dirt' },
  stone: { name: '灰石块', color: '#77828a', hard: 1.25, drop: 'stone' },
  copper: { name: '铜矿块', color: '#e28a45', hard: 1.45, drop: 'copper' },
  crystal: { name: '萤晶块', color: '#42dfc1', hard: 1.7, drop: 'crystal' },
  brick: { name: '青砖块', color: '#487d88', hard: 1.05, drop: 'brick' },
  wood: { name: '木块', color: '#946032', hard: 0.65, drop: 'wood' },
  moss: { name: '苔石块', color: '#657d5c', hard: 1.25, drop: 'stone' },
  platform: { name: '木头平台', color: '#946032', hard: 0.65, drop: 'wood' },
  leaves: { name: '树叶', color: '#4d9b55', hard: 0.35, drop: 'wood' },
  torch: { name: '火把', color: '#ffc65b', hard: 0.15, drop: 'torch' }
};
const itemNames = {
  dirt: '泥土', stone: '灰石', copper: '铜矿', crystal: '萤晶', brick: '青砖',
  wood: '木头', platform: '木头平台', torch: '火把', fang: '尖牙', core: '裂隙核心',
  pick: '硬岩镐', sword: '棱光剑', sigil: '回响符'
};
const recipes = [
  { id: 'torch', name: '火把 ×4', cost: { wood: 1, dirt: 1 }, out: 4, tip: '最先能做：照亮地下' },
  { id: 'brick', name: '青砖 ×4', cost: { stone: 3 }, out: 4, tip: '挖到灰石后可做' },
  { id: 'pick', name: '硬岩镐', cost: { wood: 3, stone: 6 }, out: 1, tip: '加快挖掘；开局已送一把' },
  { id: 'sword', name: '棱光剑', cost: { wood: 2, copper: 5, crystal: 2 }, out: 1, tip: '近战伤害更高' },
  { id: 'sigil', name: '回响符（召唤棱壳巨兽）', cost: { copper: 8, crystal: 5, fang: 3 }, out: 1, tip: '材料齐全后召唤头目' }
];
for (const weapon of officialWeapons) itemNames[weapon.id] = weapon.name;
const slots = ['dirt', 'stone', 'wood', 'brick', 'torch', 'pick', 'sword', 'platform', 'officialWeapon'];
let seed = 0;
let edits = {};
let inv = {};
let selected = 0;
let equippedWeaponId = null;
let player;
let mobs = [];
let boss = null;
let lights = [];
let keys = {};
let mouse = { x: SW * 0.54, y: SH * 0.52, left: false };
let mining = null;
let last = performance.now();
let spawnTimer = 0;
let spawnLayer = null;
let toastTimer = 0;
let won = false;
let terrainCache = new Map();
let character = null;
let projectiles = [];

function hash(x, y = 0) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function surface(x) {
  return Math.max(20, Math.min(36, Math.floor(
    27 + Math.sin(x * 0.023) * 3 + Math.sin(x * 0.071) * 1.6 + (hash(x, 3) - 0.5) * 2
  )));
}

function treeTile(x, y) {
  for (let anchor = Math.max(0, x - 2); anchor <= Math.min(W - 1, x + 2); anchor++) {
    if (hash(anchor, 22) <= 0.979) continue;
    const ground = surface(anchor);
    if (x === anchor && y >= ground - 3 && y < ground) return 'wood';
    if (y >= ground - 6 && y <= ground - 4 && Math.abs(x - anchor) <= 2) return 'leaves';
  }
  return null;
}

function terrainAtUncached(x, y) {
  if (x < 0 || x >= W || y < 0 || y >= H) return null;
  const tree = treeTile(x, y);
  if (tree) return tree;
  const s = surface(x);
  if (y < s) return null;
  if (y === s) return 'grass';
  if (y < s + 8) return 'dirt';
  if (y > H - 3) return 'stone';
  if (y > s + 7) {
    const depth = y - s;
    const cave = Math.sin(x * 0.105 + Math.sin(y * 0.15) * 2.2) + Math.cos(y * 0.27 + x * 0.037);
    const tunnelA = 28 + Math.sin(x * 0.031 + seed * 0.000001) * 6 + Math.sin(x * 0.083) * 2;
    const tunnelB = 41 + Math.sin(x * 0.024 + seed * 0.000002) * 7;
    const inTunnel = (depth >= 19 && depth <= 50 && Math.abs(depth - tunnelA) < 1.35) ||
      (depth >= 24 && depth <= 55 && Math.abs(depth - tunnelB) < 1.25);
    const roomCellX = Math.floor(x / 30);
    const roomCellY = Math.floor(depth / 17);
    let inRoom = false;
    for (let cellX = roomCellX - 1; cellX <= roomCellX + 1; cellX++) {
      for (let cellY = roomCellY - 1; cellY <= roomCellY + 1; cellY++) {
        const centerX = cellX * 30 + 8 + hash(cellX, cellY + 70) * 14;
        const centerDepth = cellY * 17 + 7 + hash(cellX + 90, cellY) * 7;
        const radiusX = 5 + hash(cellX + 180, cellY) * 3;
        const radiusY = 3 + hash(cellX, cellY + 190) * 2;
        const roomX = (x - centerX) / radiusX;
        const roomY = (depth - centerDepth) / radiusY;
        if (roomX * roomX + roomY * roomY < 1 && depth >= 18) inRoom = true;
      }
    }
    const caveThreshold = depth >= 22 ? 0.42 : 1.05;
    if (depth > 12 && (cave > caveThreshold || inTunnel || inRoom)) {
      return { type: null, depth, inTunnel, inRoom };
    }
    return { type: 'stone', depth, inTunnel, inRoom };
  }
  return { type: 'dirt', depth: y - s, inTunnel: false, inRoom: false };
}

function terrainAt(x, y) {
  const key = `${x},${y}`;
  if (!terrainCache.has(key)) terrainCache.set(key, terrainAtUncached(x, y));
  return terrainCache.get(key);
}

function veinAt(x, y, mineral, gridX, gridY, chance, minDepth, maxDepth) {
  for (let cellX = Math.floor(x / gridX) - 1; cellX <= Math.floor(x / gridX) + 1; cellX++) {
    for (let cellY = Math.floor(y / gridY) - 1; cellY <= Math.floor(y / gridY) + 1; cellY++) {
      if (hash(cellX + mineral, cellY + mineral * 17) >= chance) continue;
      const anchorX = cellX * gridX + 2 + Math.floor(hash(cellX + mineral * 3, cellY + 31) * (gridX - 4));
      const anchorY = cellY * gridY + 2 + Math.floor(hash(cellX + 47, cellY + mineral * 5) * (gridY - 4));
      const anchorDepth = anchorY - surface(anchorX);
      if (anchorDepth < minDepth || anchorDepth > maxDepth) continue;
      const dx = x - anchorX;
      const dy = y - anchorY;
      const radiusX = 1.5 + hash(cellX + 73, cellY + mineral) * 1.2;
      const radiusY = 1 + hash(cellX + mineral, cellY + 83) * 0.8;
      if (dx * dx / (radiusX * radiusX) + dy * dy / (radiusY * radiusY) > 1) continue;
      return true;
    }
  }
  return false;
}

function original(x, y) {
  const base = terrainAt(x, y);
  if (!base) return null;
  if (!base.type) {
    if (base.depth >= 13 && (base.inRoom || base.inTunnel) &&
        terrainAt(x, y + 1)?.type && terrainAt(x - 1, y)?.type && terrainAt(x + 1, y)?.type) {
      return 'stone';
    }
    return null;
  }
  if (base.type !== 'stone') return base.type;
  const exposed = [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]]
    .some(([nextX, nextY]) => !terrainAt(nextX, nextY)?.type);
  if (!exposed) return 'stone';
  if (base.depth > 10 && base.depth < 53 && veinAt(x, y, 1, 9, 7, 0.34, 11, 52)) return 'copper';
  if (base.depth >= 21 && veinAt(x, y, 2, 9, 7, 0.3, 22, 52)) return 'crystal';
  if (base.depth >= 12 && base.depth < 53 && hash(x + 431, y + 97) < 0.035) return 'moss';
  return 'stone';
}

function tile(x, y) {
  const key = `${x},${y}`;
  return Object.hasOwn(edits, key) ? edits[key] : original(x, y);
}

function fresh() {
  seed = (Math.random() * 0x7fffffff) | 0;
  terrainCache.clear();
  edits = {};
  inv = {
    dirt: 16, wood: 5, stone: 2, copper: 0, crystal: 0, brick: 0,
    torch: 4, fang: 0, core: 0, pick: 1, sword: 0, sigil: 0, ...Object.fromEntries(officialWeapons.map(w => [w.id, 1]))
  };
  selected = 0;
  equippedWeaponId = null;
  if (character) {
    equippedWeaponId = officialWeapons.find(weapon => weapon.type === character.weaponPref)?.id || null;
  }
  won = false;
  player = {
    x: W * T * 0.5,
    y: (surface(Math.floor(W / 2)) + 1) * T - 35,
    vx: 0, vy: 0, w: 17, h: 34, ground: false, face: 1,
    coyote: 0, buffer: 0, hp: 100, attack: 0, fallStartY: null, invuln: 0
  };
  mobs = [];
  spawnLayer = null;
  boss = null;
  lights = [];
  localStorage.removeItem(SAVE_KEY);
  save();
  refresh();
  say('新世界已生成：向下探索，寻找萤晶与回响符材料。');
}

function save() {
  const data = {
    seed, edits, inv, selected, equippedWeaponId, won, characterId: character?.mbti || null,
    player: { x: player.x, y: player.y, hp: player.hp },
    lights, bossDefeated: won
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!data || !data.seed) throw new Error('missing save');
    seed = data.seed;
    character = characterRoster.find(item => item.mbti === data.characterId) || null;
    terrainCache.clear();
    edits = data.edits || {};
    inv = { ...data.inv };
    for (const weapon of officialWeapons) inv[weapon.id] = inv[weapon.id] ?? 1;
    // 旧存档可能 pick 为 0；本期优化保证至少有一把硬岩镐可挖。
    if (!(inv.pick > 0)) inv.pick = 1;
    equippedWeaponId = officialWeapons.some(weapon => weapon.id === data.equippedWeaponId)
      ? data.equippedWeaponId : null;
    selected = Number.isInteger(data.selected) ? data.selected : 0;
    if (selected >= 8 && selected < 8 + officialWeapons.length) {
      equippedWeaponId = officialWeapons[selected - 8].id;
      selected = 8;
    } else if (selected >= slots.length) {
      selected = 0;
    }
    if (!equippedWeaponId && character) {
      equippedWeaponId = officialWeapons.find(weapon => weapon.type === character.weaponPref)?.id || null;
    }
    won = !!data.won;
    lights = data.lights || [];
    player = {
      x: data.player.x, y: data.player.y, vx: 0, vy: 0, w: 17, h: 34,
      ground: false, face: 1, coyote: 0, buffer: 0, hp: data.player.hp || 100,
      attack: 0, fallStartY: null, invuln: 0
    };
    mobs = [];
    spawnLayer = null;
    boss = null;
    refresh();
    if (character) say('已加载本期独立世界存档。');
    else openCharacterSelect();
  } catch {
    fresh();
    openCharacterSelect();
  }
}

function openCharacterSelect() {
  const panel = document.querySelector('#character-select');
  panel.hidden = false;
}

function closeCharacterSelect() {
  document.querySelector('#character-select').hidden = true;
}

function renderCharacters() {
  document.querySelector('#character-grid').innerHTML = characterRoster.map((item, index) =>
    `<button class="character-card ${character?.mbti === item.mbti ? 'active' : ''}" data-character="${item.mbti}" style="--primary:${item.primary};--secondary:${item.secondary};--accent:${item.accent}">` +
    `<img src="${item.avatar}" alt="${item.name}头像"><b>${item.name}</b><span>${item.mbti}</span></button>`
  ).join('');
  document.querySelectorAll('[data-character]').forEach(button => button.onclick = () => {
    character = characterRoster.find(item => item.mbti === button.dataset.character);
    keys = {};
    const preferred = officialWeapons.find(weapon => weapon.type === character.weaponPref);
    if (preferred) equippedWeaponId = preferred.id;
    selected = 8;
    document.querySelector('#character-avatar').src = character.avatar;
    document.querySelector('#character-name').textContent = character.name;
    document.querySelector('#character-mbti').textContent = `${character.mbti} · ${character.title}`;
    document.querySelector('#character-badge').hidden = false;
    closeCharacterSelect();
    save();
    refresh();
  });
}

function say(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = 2.8;
}

function depthAt(x, y) {
  return Math.max(0, Math.floor(y / T) - surface(Math.floor(x / T)));
}

function layer() {
  const depth = depthAt(player.x, player.y);
  return depth < 2 ? '地表' : depth < 22 ? '地下' : '洞穴';
}

function screenPos(x, y, cx, cy) {
  return [(x * T - cx + SW / 2) | 0, (y * T - cy + SH / 2) | 0];
}

function drawBlock(x, y, type, sx, sy) {
  const definition = defs[type];
  if (!definition) return;
  if (type === 'platform') {
    ctx.fillStyle = '#392516';
    ctx.fillRect(sx + 1, sy + 9, T - 2, 4);
    if (artImages.platform?.complete && artImages.platform.naturalWidth) {
      ctx.drawImage(artImages.platform, sx, sy + 6, T, 6);
    } else {
      ctx.fillStyle = '#b17a45';
      ctx.fillRect(sx + 1, sy + 6, T - 2, 4);
    }
    return;
  }
  const artKey = type === 'moss' ? 'stone' : type;
  const image = artImages[artKey];
  if (image?.complete && image.naturalWidth && ['grass','dirt','stone','moss','wood','copper','crystal','brick'].includes(type)) {
    ctx.drawImage(image, sx - 1, sy - 1, T + 2, T + 2);
    if (type === 'moss') {
      ctx.globalAlpha = 0.25;
      ctx.drawImage(artImages.grass, sx - 1, sy - 1, T + 2, T + 2);
      ctx.globalAlpha = 1;
    }
    return;
  }
  ctx.fillStyle = definition.color;
  if (type === 'leaves') {
    ctx.fillRect(sx + 2, sy + 2, T - 4, T - 4);
    ctx.fillStyle = '#77c66b';
    ctx.fillRect(sx + 5, sy + 5, 5, 4);
    ctx.fillRect(sx + 15, sy + 12, 5, 5);
    ctx.fillStyle = '#347a45';
    ctx.fillRect(sx + 4, sy + 17, 6, 4);
    return;
  }
  ctx.fillRect(sx, sy, T, T);
  ctx.fillStyle = 'rgba(255,255,255,.15)';
  ctx.fillRect(sx + 1, sy + 1, T - 2, 3);
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.fillRect(sx + 1, sy + T - 4, T - 2, 3);
  ctx.strokeStyle = '#17242a66';
  ctx.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
  if (type === 'copper') {
    ctx.fillStyle = '#ffd18a';
    ctx.fillRect(sx + 5, sy + 6, 4, 3);
    ctx.fillRect(sx + 15, sy + 15, 3, 3);
    ctx.fillStyle = '#a95132';
    ctx.fillRect(sx + 13, sy + 5, 4, 3);
  }
  if (type === 'crystal') {
    ctx.fillStyle = 'rgba(126,255,220,.5)';
    ctx.fillRect(sx + 4, sy + 5, 7, 6);
    ctx.fillStyle = '#c0fff0';
    ctx.fillRect(sx + 7, sy + 6, 3, 3);
    ctx.fillRect(sx + 15, sy + 15, 4, 3);
  }
  if (type === 'torch') {
    ctx.fillStyle = '#ffef9a';
    ctx.fillRect(sx + 10, sy + 7, 4, 11);
    ctx.fillStyle = '#ff8b37';
    ctx.fillRect(sx + 11, sy + 3, 3, 5);
  }
}

function draw() {
  const cx = player.x;
  const cy = cameraY();
  const depth = depthAt(player.x, player.y);
  ctx.fillStyle = depth < 3 ? '#79b9d0' : '#182630';
  ctx.fillRect(0, 0, SW, SH);
  if (depth < 3) {
    ctx.fillStyle = '#d7efc1';
    ctx.fillRect(0, SH * 0.65, SW, SH * 0.35);
  }
  const x0 = Math.max(0, Math.floor((cx - SW / 2) / T) - 1);
  const x1 = Math.min(W, Math.ceil((cx + SW / 2) / T) + 1);
  const y0 = Math.max(0, Math.floor((cy - SH / 2) / T) - 1);
  const y1 = Math.min(H, Math.ceil((cy + SH / 2) / T) + 1);

  // Draw the distant scenery before the terrain tiles.
  if (depth < 4) {
    for (let x = x0; x < x1; x++) {
      if (hash(x, 24) <= 0.982) continue;
      const [sx, sy] = screenPos(x, surface(x) - 7, cx, cy);
      ctx.fillStyle = '#47754d';
      ctx.fillRect(sx - 20, sy + 18, 64, 54);
    }
  }
  // Background walls are decorative only and never enter tile collision.
  const dirtWall = artImages.wallDirt;
  const stoneWall = artImages.wallStone;
  for (let x = x0; x < x1; x++) {
    for (let y = y0; y < y1; y++) {
      if (y < surface(x) + 8 || tile(x, y)) continue;
      const [sx, sy] = screenPos(x, y, cx, cy);
      const wall = y - surface(x) < 23 ? dirtWall : stoneWall;
      if (wall?.complete && wall.naturalWidth) ctx.drawImage(wall, sx, sy, T, T);
      else {
        ctx.fillStyle = y - surface(x) < 23 ? '#46382e' : '#343940';
        ctx.fillRect(sx, sy, T, T);
      }
    }
  }
  for (let x = x0; x < x1; x++) {
    for (let y = y0; y < y1; y++) {
      const type = tile(x, y);
      if (!type) continue;
      const [sx, sy] = screenPos(x, y, cx, cy);
      drawBlock(x, y, type, sx, sy);
    }
  }

  for (const mob of mobs) drawMob(mob, cx, cy);
  if (boss) drawBoss(cx, cy);

  // Underground darkness is composited from a reusable offscreen mask.
  if (depth >= 3) {
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, SW, SH);
    lightCtx.fillStyle = 'rgba(3,7,12,.96)';
    lightCtx.fillRect(0, 0, SW, SH);
    lightCtx.globalCompositeOperation = 'destination-out';
    const [px, py] = screenPos(player.x / T, player.y / T, cx, cy);
    const playerRadius = depth >= 22 ? 64 : 52;
    const playerAlpha = depth >= 22 ? 0.96 : 0.93;
    const playerGlow = lightCtx.createRadialGradient(px, py, 5, px, py, playerRadius);
    playerGlow.addColorStop(0, `rgba(0,0,0,${playerAlpha})`);
    playerGlow.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = playerGlow;
    lightCtx.fillRect(px - playerRadius, py - playerRadius, playerRadius * 2, playerRadius * 2);
    for (const light of lights) {
      const [lx, ly] = screenPos(light.x, light.y, cx, cy);
      const glow = lightCtx.createRadialGradient(lx, ly, 5, lx, ly, 220);
      glow.addColorStop(0, 'rgba(0,0,0,1)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = glow;
      lightCtx.fillRect(lx - 220, ly - 220, 440, 440);
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
  }

  drawPlayer(cx, cy);
  drawTarget(cx, cy);
  const layerName = layer();
  document.querySelector('#stats').innerHTML =
    `<b>${layerName}</b> · 深度 ${depth} 格　❤️ ${Math.ceil(player.hp)} / 100　${won ? '🏅 已击败棱壳巨兽' : ''}`;
}

function drawPlayer(cx, cy) {
  const [x, y] = screenPos(player.x / T, player.y / T, cx, cy);
  ctx.globalAlpha = player.invuln > 0 && Math.floor(player.invuln * 12) % 2 ? 0.62 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(player.face, 1);
  const c = character || characterRoster[0];
  const mbti = c.mbti.toLowerCase();
  const idle = artImages[`char-${mbti}`];
  const frames = actionFrames[mbti];
  const selectedId = slots[selected] === 'officialWeapon' ? equippedWeaponId : slots[selected];
  const selectedWeapon = officialWeapons.find(item => item.id === selectedId);
  const isGunAttack = player.attack > 0 && selectedWeapon?.type === 'gun';
  let sideView = idle;
  if (frames && player.attack > 0 && !isGunAttack) {
    const swing = artImages[`char-${mbti}-swing`];
    const elapsed = 0.22 - player.attack;
    sideView = swing[Math.min(swing.length - 1, Math.floor(elapsed / (0.22 / swing.length)))];
  } else if (frames && !player.ground) {
    const jump = artImages[`char-${mbti}-jump`];
    sideView = jump[player.vy < 0 ? 0 : 1];
  } else if (frames && player.ground && (Math.abs(player.vx) > 18 || keys.d || keys.a || keys.arrowright || keys.arrowleft)) {
    const walk = artImages[`char-${mbti}-walk`];
    sideView = walk[Math.floor(actionAnimTime * 9) % walk.length];
  }
  if (!sideView?.complete || !sideView.naturalWidth) sideView = idle;
  if (sideView?.complete && sideView.naturalWidth) {
    const height = player.h;
    const width = height * sideView.naturalWidth / sideView.naturalHeight;
    ctx.drawImage(sideView, -width / 2, -height / 2, width, height);
  } else {
    ctx.fillStyle = c.primary;
    ctx.fillRect(-9, -14, 18, 13);
    ctx.fillStyle = c.accent;
    ctx.fillRect(3, -11, 2, 2);
    ctx.fillStyle = c.secondary;
    ctx.fillRect(-8, 0, 16, 15);
    ctx.fillStyle = c.primary;
    ctx.fillRect(-8, 15, 6, 9);
    ctx.fillRect(2, 15, 6, 9);
  }
  const heldId = slots[selected] === 'officialWeapon' ? equippedWeaponId : slots[selected];
  const heldWeapon = officialWeapons.findIndex(w => w.id === heldId);
  if (heldWeapon >= 0 && heldWeaponImages[heldWeapon]?.complete && heldWeaponImages[heldWeapon].naturalWidth) {
    const ranged = officialWeapons[heldWeapon].type === 'gun';
    const image = heldWeaponImages[heldWeapon];
    const ratio = image.naturalWidth / image.naturalHeight;
    const width = ranged ? player.h * 0.8 : Math.min(player.h * 0.9, player.h * 0.5 * ratio);
    const height = width / ratio;
    ctx.drawImage(image, 7, 3 - height / 2, width, height);
  } else if (heldId === 'pick' || heldId === 'sword') {
    ctx.save();
    ctx.translate(10, 5);
    ctx.rotate(-Math.PI / 4);
    ctx.strokeStyle = heldId === 'pick' ? '#b98755' : '#d8e8ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 11);
    ctx.stroke();
    ctx.strokeStyle = heldId === 'pick' ? '#c7d0d3' : '#7ce8ed';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-7, -9);
    ctx.lineTo(7, -9);
    ctx.stroke();
    ctx.restore();
  }
  if (player.attack > 0) {
    const heldId = slots[selected] === 'officialWeapon' ? equippedWeaponId : slots[selected];
    const weapon = officialWeapons.find(item => item.id === heldId);
    ctx.strokeStyle = weapon?.type === 'gun' ? '#a6fff0' : '#f8e58e';
    ctx.lineWidth = weapon?.type === 'gun' ? 3 : 4;
    ctx.beginPath();
    if (weapon?.type === 'gun') {
      ctx.moveTo(18, 3);
      ctx.lineTo(52, 3);
    } else {
      ctx.arc(12, 3, 22, -1, 1);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawMob(mob, cx, cy) {
  const [x, y] = screenPos(mob.x / T, mob.y / T, cx, cy);
  const art = artImages[mob.kind === '草团兽' ? 'grassblob' : mob.kind === '泥壳虫' ? 'mudbug' : 'caveblob'];
  if (art?.complete && art.naturalWidth) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(mob.vx < 0 ? -1 : 1, 1);
    ctx.drawImage(art, -mob.w / 2 - 5, y - mob.h / 2 - 5, mob.w + 10, mob.h + 10);
    ctx.restore();
    return;
  }
  const colors = { 草团兽: '#77a76b', 泥壳虫: '#c37c50', 洞穴弹团: '#916ac4' };
  ctx.fillStyle = colors[mob.kind] || '#c37c50';
  ctx.fillRect(x - 11, y - 11, 22, 22);
  ctx.fillStyle = '#20252a';
  ctx.fillRect(x - 5, y - 3, 3, 3);
  ctx.fillRect(x + 3, y - 3, 3, 3);
  ctx.fillStyle = '#e3c568';
  ctx.fillRect(x - 7, y + 12, 14, 3);
}

function drawBoss(cx, cy) {
  const [x, y] = screenPos(boss.x / T, boss.y / T, cx, cy);
  const art = artImages.boss;
  if (art?.complete && art.naturalWidth) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(boss.vx < 0 ? -1 : 1, 1);
    ctx.drawImage(art, -boss.w / 2 - 6, y - boss.h / 2 - 10, boss.w + 12, boss.h + 18);
    ctx.restore();
  }
  else {
  ctx.fillStyle = '#764eaa';
  ctx.fillRect(x - 34, y - 31, 68, 62);
  ctx.fillStyle = '#392d58';
  ctx.fillRect(x - 23, y - 20, 46, 32);
  ctx.fillStyle = '#ffdb75';
  ctx.fillRect(x - 15, y - 12, 8, 7);
  ctx.fillRect(x + 7, y - 12, 8, 7);
  ctx.fillStyle = '#a8d6c9';
  ctx.fillRect(x - 28, y + 30, 18, 9);
  ctx.fillRect(x + 10, y + 30, 18, 9);
  }
  ctx.fillStyle = '#3c273f';
  ctx.fillRect(x - 40, y - 47, 80, 7);
  ctx.fillStyle = '#f16f68';
  ctx.fillRect(x - 39, y - 46, 78 * Math.max(0, boss.hp / boss.max), 5);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui';
  ctx.fillText('棱壳巨兽', x - 31, y - 51);
}

function targetTile() {
  return {
    x: Math.floor((mouse.x + player.x - SW / 2) / T),
    y: Math.floor((mouse.y + cameraY() - SH / 2) / T)
  };
}

function drawTarget(cx, cy) {
  const { x: tx, y: ty } = targetTile();
  if (tx < 0 || ty < 0 || tx >= W || ty >= H) return;
  const [x, y] = screenPos(tx, ty, cx, cy);
  ctx.strokeStyle = '#fff8a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
  if (mining && mining.x === tx && mining.y === ty) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y + T - 3, T * mining.progress, 3);
  }
}

function solidAt(px, py) {
  const type = tile(Math.floor(px / T), Math.floor(py / T));
  return !!type && type !== 'torch' && type !== 'leaves' && type !== 'platform';
}

function boxHits(x, y, width, height) {
  const halfW = width / 2;
  const halfH = height / 2;
  const left = Math.floor((x - halfW + 0.01) / T);
  const right = Math.floor((x + halfW - 0.01) / T);
  const top = Math.floor((y - halfH + 0.01) / T);
  const bottom = Math.floor((y + halfH - 0.01) / T);
  for (let tx = left; tx <= right; tx++) {
    for (let ty = top; ty <= bottom; ty++) {
      if (solidAt(tx * T + T / 2, ty * T + T / 2)) return true;
    }
  }
  return false;
}

function groundAt(body) {
  const footY = body.y + body.h / 2 + 1;
  const inset = Math.min(4, body.w / 4);
  if ([body.x - body.w / 2 + inset, body.x, body.x + body.w / 2 - inset]
    .some(footX => solidAt(footX, footY))) return true;
  const row = Math.floor(footY / T);
  const platformTop = row * T + 6;
  return Math.abs(footY - platformTop) <= 3 && tile(Math.floor(body.x / T), row) === 'platform';
}

function bossSpawnPosition() {
  const minDistance = T * 4;
  const maxDistance = T * 12;
  const feetY = player.y + player.h / 2;
  const playerFloorRow = Math.floor((feetY + 2) / T);
  const minFloorRow = Math.max(4, playerFloorRow - 5);
  const maxFloorRow = Math.min(H - 3, playerFloorRow + 6);
  const isClearFloor = (x, floorRow) => {
    const left = Math.floor((x - 34 + 1) / T);
    const right = Math.floor((x + 34 - 1) / T);
    if (left < 1 || right >= W - 1) return false;
    for (let tx = left; tx <= right; tx++) {
      if (!solidAt(tx * T + T / 2, floorRow * T + 1)) return false;
      for (let ty = floorRow - 1; ty >= floorRow - 3; ty--) {
        if (solidAt(tx * T + T / 2, ty * T + T / 2)) return false;
      }
    }
    const y = floorRow * T - 31;
    const overlapsPlayer = Math.abs(x - player.x) < (68 + player.w) / 2 + 4 &&
      Math.abs(y - player.y) < (62 + player.h) / 2 + 4;
    return !overlapsPlayer;
  };

  for (let distance = minDistance; distance <= maxDistance; distance += T) {
    for (const direction of [1, -1]) {
      const x = Math.round((player.x + direction * distance) / T) * T + T / 2;
      for (let delta = 0; delta <= maxFloorRow - minFloorRow; delta++) {
        const rows = delta === 0 ? [playerFloorRow] : [playerFloorRow - delta, playerFloorRow + delta];
        for (const floorRow of rows) {
          if (floorRow < minFloorRow || floorRow > maxFloorRow || !isClearFloor(x, floorRow)) continue;
          return { x, y: floorRow * T - 31 };
        }
      }
    }
  }

  const floorRow = Math.max(4, Math.min(H - 3, playerFloorRow));
  const side = player.x + T * 6 < (W - 5) * T ? 1 : -1;
  const x = Math.max(5 * T, Math.min((W - 5) * T, player.x + side * T * 6));
  const left = Math.floor((x - 42) / T);
  const right = Math.floor((x + 42) / T);
  for (let tx = left; tx <= right; tx++) {
    edits[`${tx},${floorRow}`] = 'stone';
    for (let ty = floorRow - 1; ty >= floorRow - 3; ty--) {
      if (tx * T < player.x + player.w / 2 && (tx + 1) * T > player.x - player.w / 2) continue;
      edits[`${tx},${ty}`] = null;
    }
  }
  terrainCache.clear();
  return { x, y: floorRow * T - 31 };
}

function pushOut(body) {
  if (!boxHits(body.x, body.y, body.w, body.h)) return;
  const step = 1;
  const maxDistance = T * 8;
  for (let distance = step; distance <= maxDistance; distance += step) {
    const candidates = [
      [body.x, body.y - distance],
      [body.x - distance, body.y],
      [body.x + distance, body.y],
      [body.x, body.y + distance]
    ];
    for (const [x, y] of candidates) {
      if (boxHits(x, y, body.w, body.h)) continue;
      body.x = x;
      body.y = y;
      body.vx = 0;
      body.vy = 0;
      return;
    }
  }
}

function moveBody(body, dt, gravity = 920) {
  pushOut(body);
  body.ground = groundAt(body);
  body.vy = Math.min(580, body.vy + gravity * dt);
  const nextX = body.x + body.vx * dt;
  if (!boxHits(nextX, body.y, body.w, body.h)) {
    body.x = nextX;
  } else {
    body.vx = 0;
  }
  body.ground = false;
  const nextY = body.y + body.vy * dt;
  if (body.vy >= 0) {
    const oldBottom = body.y + body.h / 2;
    const newBottom = nextY + body.h / 2;
    let landingY = Infinity;
    const left = body.x - body.w / 2 + 0.01;
    const right = body.x + body.w / 2 - 0.01;
    for (let tx = Math.floor(left / T); tx <= Math.floor(right / T); tx++) {
      for (let ty = Math.floor(oldBottom / T); ty <= Math.floor(newBottom / T); ty++) {
        if (tile(tx, ty) !== 'platform') continue;
        const top = ty * T + 6;
        if (oldBottom <= top && newBottom >= top && right > tx * T && left < (tx + 1) * T) landingY = Math.min(landingY, top);
      }
    }
    if (landingY < Infinity && !boxHits(body.x, nextY, body.w, body.h)) {
      body.y = landingY - body.h / 2;
      body.ground = true;
      body.vy = 0;
      body.x = Math.max(10 * T, Math.min((W - 10) * T, body.x));
      return;
    }
  }
  if (!boxHits(body.x, nextY, body.w, body.h)) {
    body.y = nextY;
  } else if (body.vy > 0) {
    const halfH = body.h / 2;
    const oldBottom = body.y + halfH;
    const newBottom = nextY + halfH;
    const left = body.x - body.w / 2 + 0.01;
    const right = body.x + body.w / 2 - 0.01;
    let landingY = Infinity;
    for (let tx = Math.floor(left / T); tx <= Math.floor(right / T); tx++) {
      const tileLeft = tx * T;
      const tileRight = tileLeft + T;
      if (right <= tileLeft || left >= tileRight) continue;
      const firstY = Math.floor(oldBottom / T);
      const lastY = Math.floor(newBottom / T);
      for (let ty = firstY; ty <= lastY; ty++) {
        const top = ty * T;
        if (top < oldBottom || top > newBottom || !solidAt(tileLeft + T / 2, top + 1)) continue;
        landingY = Math.min(landingY, top);
      }
    }
    if (landingY < Infinity) {
      body.y = landingY - halfH;
      body.ground = true;
    } else {
      body.ground = false;
    }
    body.vy = 0;
  } else if (body.vy < 0) {
    const halfH = body.h / 2;
    const oldTop = body.y - halfH;
    const newTop = nextY - halfH;
    let ceilingY = -Infinity;
    for (let tx = Math.floor((body.x - body.w / 2 + 0.01) / T);
      tx <= Math.floor((body.x + body.w / 2 - 0.01) / T); tx++) {
      const tileLeft = tx * T;
      const tileRight = tileLeft + T;
      if (body.x + body.w / 2 <= tileLeft || body.x - body.w / 2 >= tileRight) continue;
      for (let ty = Math.floor(newTop / T); ty <= Math.floor(oldTop / T); ty++) {
        const bottom = (ty + 1) * T;
        if (bottom > oldTop || bottom < newTop || !solidAt(tileLeft + T / 2, bottom - 1)) continue;
        ceilingY = Math.max(ceilingY, bottom);
      }
    }
    if (ceilingY > -Infinity) body.y = ceilingY + halfH;
    body.ground = false;
    body.vy = 0;
  }
  body.ground = body.ground || (body.vy >= 0 && groundAt(body));
  body.x = Math.max(10 * T, Math.min((W - 10) * T, body.x));
  body.y = Math.max(body.h / 2, Math.min((H - 2) * T, body.y));
}

function move(dt) {
  const direction = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  if (direction) {
    player.vx += direction * 1300 * dt;
    player.vx = Math.max(-220, Math.min(220, player.vx));
    player.face = direction;
  } else {
    player.vx *= Math.pow(player.ground ? 0.0008 : 0.12, dt);
  }
  player.buffer = Math.max(0, player.buffer - dt);
  player.coyote = player.ground ? 0.105 : Math.max(0, player.coyote - dt);
  if (player.buffer > 0 && player.coyote > 0) {
    player.vy = -490;
    player.ground = false;
    player.coyote = 0;
    player.buffer = 0;
  }
  if (!(keys.space || keys.w || keys.arrowup) && player.vy < -220) player.vy = -220;
  if (!player.ground && player.fallStartY === null) player.fallStartY = player.y;
  const descendingSpeed = player.vy;
  moveBody(player, dt, 900);
  if (player.ground && player.fallStartY !== null) {
    const fallDistance = player.y - player.fallStartY;
    if (fallDistance > T * 4 || descendingSpeed > 380) player.invuln = 1.5;
    player.fallStartY = null;
  }
}

function digReachOk(tx, ty) {
  return Math.hypot(tx * T + T / 2 - player.x, ty * T + T / 2 - player.y) <= T * 5.5;
}

function softBlock(type) {
  return !!type && defs[type] && defs[type].hard <= 0.7;
}

function breakTile(tx, ty, type) {
  edits[`${tx},${ty}`] = null;
  if (player.ground && !groundAt(player)) {
    player.ground = false;
    player.coyote = 0;
  }
  const drop = defs[type].drop;
  inv[drop] = (inv[drop] || 0) + 1;
  if (type === 'torch') lights = lights.filter(light => light.x !== tx || light.y !== ty);
  mining = null;
  refresh();
  save();
}

function faceTowardMouse() {
  const worldX = mouse.x + player.x - SW / 2;
  if (Math.abs(worldX - player.x) > 6) player.face = Math.sign(worldX - player.x) || player.face;
}

function mine(dt) {
  if (!mouse.left) return;
  const { x: tx, y: ty } = targetTile();
  const type = tile(tx, ty);
  if (!type || !defs[type] || !digReachOk(tx, ty)) {
    if (mining) mining = null;
    return;
  }
  faceTowardMouse();
  if (!mining || mining.x !== tx || mining.y !== ty) mining = { x: tx, y: ty, progress: 0 };
  const toolSpeed = (inv.pick > 0 ? 2.2 : 1.15) * (softBlock(type) ? 3.2 : 1);
  mining.progress += dt * toolSpeed / defs[type].hard;
  if (mining.progress < 1) return;
  breakTile(tx, ty, type);
}

function finishSoftMineOnRelease() {
  if (!mining) return;
  const type = tile(mining.x, mining.y);
  if (!softBlock(type) || !digReachOk(mining.x, mining.y)) {
    mining = null;
    return;
  }
  // 软块支持“点一下”：若按下时还没挖完，松手也收尾挖掉。
  breakTile(mining.x, mining.y, type);
}

function place() {
  const { x: tx, y: ty } = targetTile();
  const id = slots[selected] === 'officialWeapon' ? equippedWeaponId : slots[selected];
  const placeable = ['dirt', 'stone', 'wood', 'brick', 'torch', 'platform'].includes(id);
  const inventoryId = id === 'platform' ? 'wood' : id;
  if (!placeable || !inv[inventoryId] || tx < 0 || ty < 0 || tx >= W || ty >= H || tile(tx, ty)) return;
  if (Math.hypot(tx * T + 12 - player.x, ty * T + 12 - player.y) > T * 5) return;
  const overlapsPlayer = tx * T + T > player.x - player.w / 2 &&
    tx * T < player.x + player.w / 2 &&
    ty * T + T > player.y - player.h / 2 &&
    ty * T < player.y + player.h / 2;
  if (overlapsPlayer) return;
  if (id === 'torch') {
    const supported = [[tx, ty - 1], [tx + 1, ty], [tx, ty + 1], [tx - 1, ty]]
      .some(([x, y]) => solidAt(x * T + T / 2, y * T + T / 2));
    if (!supported) return;
  }
  edits[`${tx},${ty}`] = id;
  if (id === 'torch') lights.push({ x: tx, y: ty });
  inv[inventoryId]--;
  save();
  refresh();
}

function attackTargetInFront(entity, reachX, reachY) {
  const dx = entity.x - player.x;
  const dy = entity.y - player.y;
  if (Math.abs(dx) > reachX || Math.abs(dy) > reachY) return false;
  // 同列或面向目标即可命中；避免 Math.sign(0) 导致贴脸打不中。
  return dx === 0 || Math.sign(dx) === player.face || Math.abs(dx) < 18;
}

function attack() {
  if (!player || player.attack > 0) return;
  faceTowardMouse();
  player.attack = 0.22;
  const equippedId = slots[selected] === 'officialWeapon' ? equippedWeaponId : slots[selected];
  const weapon = officialWeapons.find(item => item.id === equippedId);
  const craftedSword = !weapon && inv.sword > 0 && slots[selected] === 'sword';
  const isGun = weapon?.type === 'gun';
  const isSpear = weapon?.type === 'spear';
  const reach = isGun ? 280 : isSpear ? 108 : craftedSword ? 86 : weapon ? 84 : 78;
  const damage = isGun ? 19 : isSpear ? 22 : weapon ? 24 : craftedSword ? 38 : 22;
  let hitCount = 0;
  for (const mob of mobs) {
    if (!attackTargetInFront(mob, reach, isGun ? 48 : 62)) continue;
    mob.hp -= damage;
    mob.vx = player.face * (isGun ? 125 : 220);
    hitCount += 1;
  }
  if (boss && attackTargetInFront(boss, isGun ? 280 : 96, isGun ? 52 : 80)) {
    boss.hp -= isGun ? 14 : weapon ? (isSpear ? 18 : 20) : craftedSword ? 28 : 16;
    boss.vx = player.face * (isGun ? 55 : 115);
    hitCount += 1;
    if (boss.hp <= 0) {
      boss = null;
      won = true;
      inv.core = (inv.core || 0) + 1;
      inv.crystal += 8;
      say('棱壳巨兽被击败！获得裂隙核心与萤晶。');
      save();
      refresh();
    }
  }
  if (!hitCount) {
    const near = mobs.some(mob => Math.hypot(mob.x - player.x, mob.y - player.y) < 140) ||
      (boss && Math.hypot(boss.x - player.x, boss.y - player.y) < 160);
    if (near && toastTimer <= 0) say('再靠近一点，或把准星对准怪物后左键攻击');
  }
}

function spawnPosition() {
  const playerDepth = depthAt(player.x, player.y);
  const wantedLayer = playerDepth < 2 ? 0 : playerDepth < 22 ? 1 : 2;
  const baseX = Math.floor(player.x / T);
  const baseY = Math.floor(player.y / T);
  const minDistance = wantedLayer === 2 ? 9 : 4;
  const maxDistance = wantedLayer === 2 ? 14 : 12;
  for (let distance = minDistance; distance <= maxDistance; distance++) {
    for (const sign of [Math.random() < 0.5 ? -1 : 1, 1, -1]) {
      const tx = Math.max(10, Math.min(W - 11, baseX + distance * sign));
      for (let offset = -5; offset <= 5; offset++) {
        const ty = baseY + offset;
        const candidateDepth = Math.max(0, ty - surface(tx));
        const candidateLayer = candidateDepth < 2 ? 0 : candidateDepth < 22 ? 1 : 2;
        if (candidateLayer !== wantedLayer || tile(tx, ty) || tile(tx, ty - 1) ||
          !solidAt(tx * T + T / 2, (ty + 1) * T + 1)) continue;
        if (boxHits(tx * T + T / 2, ty * T + T / 2, 22, 22)) continue;
        return { x: tx * T + T / 2, y: ty * T + T / 2, layer: wantedLayer };
      }
    }
  }
  return null;
}

function ai(dt) {
  const currentLayer = layer();
  const layerForMob = { 地表: 0, 地下: 1, 洞穴: 2 }[currentLayer];
  if (spawnLayer !== layerForMob) {
    spawnLayer = layerForMob;
    spawnTimer = layerForMob === 2 ? 4 : 2.5;
  }
  for (let i = mobs.length - 1; i >= 0; i--) {
    const mob = mobs[i];
    const distance = Math.hypot(mob.x - player.x, mob.y - player.y) / T;
    if (mob.layer !== layerForMob || distance > 30) {
      mob.clearTimer = (mob.clearTimer || 0) + dt;
      if (mob.clearTimer >= 4) mobs.splice(i, 1);
    } else {
      mob.clearTimer = 0;
    }
  }

  spawnTimer -= dt;
  const layerCounts = [0, 0, 0];
  for (const mob of mobs) layerCounts[mob.layer]++;
  const layerLimits = [2, 3, 3];
  const spawnDelays = [12, 5.5, 5.5];
  if (spawnTimer <= 0 && mobs.length < 5 && layerCounts[layerForMob] < layerLimits[layerForMob]) {
    spawnTimer = spawnDelays[layerForMob];
    const position = spawnPosition();
    if (position) {
      const kind = position.layer === 0 ? '草团兽' : position.layer === 1 ? '泥壳虫' : '洞穴弹团';
      mobs.push({ kind, ...position, hp: 32, vx: 0, vy: 0, w: 22, h: 22, ground: false, hit: 0 });
    }
  }
  for (const mob of mobs) {
    const dx = player.x - mob.x;
    mob.vx += Math.sign(dx) * 90 * dt;
    mob.vx = Math.max(-80, Math.min(80, mob.vx));
    moveBody(mob, dt, 900);
    if (Math.abs(dx) < 24 && Math.abs(player.y - mob.y) < 40) {
      mob.hit += dt;
      if (mob.hit > 1 && player.invuln <= 0) {
        player.hp -= 7;
        mob.hit = 0;
      }
    }
  }
  for (let i = mobs.length - 1; i >= 0; i--) {
    if (mobs[i].hp > 0) continue;
    const mob = mobs[i];
    const drop = mob.kind === '草团兽' ? 'wood' : mob.kind === '泥壳虫' ? 'fang' : 'crystal';
    inv[drop] = (inv[drop] || 0) + 1;
    mobs.splice(i, 1);
    refresh();
    save();
  }
  if (player.hp <= 0) {
    player.hp = 100;
    player.x = W * T / 2;
    player.y = (surface(W / 2) + 1) * T - 35;
    player.vx = player.vy = 0;
    say('你在营地恢复了体力，掉落材料已保留。');
  }
  updateBoss(dt);
}

function updateBoss(dt) {
  if (!boss) return;
  boss.timer += dt;
  if (player.y - boss.y >= T * 2.5 && boss.phase !== 'descend') {
    boss.phase = 'descend';
    boss.timer = 0;
    boss.vy = Math.max(0, boss.vy);
  }
  if (boss.phase === 'descend') {
    boss.vx = Math.sign(player.x - boss.x) * 145;
    if (boss.ground && player.y - boss.y < T * 1.5) {
      boss.phase = 'rest';
      boss.timer = 0;
      boss.vx = 0;
    }
  } else if (boss.phase === 'rest' && boss.timer >= 2.2) {
    boss.phase = 'leap';
    boss.timer = 0;
    boss.vy = -360;
    boss.vx = Math.sign(player.x - boss.x) * 80;
  } else if (boss.phase === 'leap' && boss.ground) {
    boss.phase = 'charge';
    boss.timer = 0;
    boss.vx = Math.sign(player.x - boss.x) * 255;
  } else if (boss.phase === 'charge' && boss.timer >= 0.65) {
    boss.phase = 'rest';
    boss.timer = 0;
    boss.vx = 0;
  }
  moveBody(boss, dt, 900);
  if (Math.abs(boss.x - player.x) < 47 && Math.abs(boss.y - player.y) < 55) {
    boss.touch += dt;
    if (boss.touch > 1 && player.invuln <= 0) {
      player.hp -= 14;
      boss.touch = 0;
    }
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (toastTimer > 0) {
    toastTimer = Math.max(0, toastTimer - dt);
    if (toastTimer === 0) {
      const toast = document.querySelector('#toast');
      toast.textContent = '';
      toast.hidden = true;
    }
  }
  if (!character) {
    draw();
    requestAnimationFrame(frame);
    return;
  }
  actionAnimTime += dt;
  move(dt);
  player.invuln = Math.max(0, player.invuln - dt);
  mine(dt);
  ai(dt);
  player.attack = Math.max(0, player.attack - dt);
  draw();
  requestAnimationFrame(frame);
}

function refresh() {
  document.querySelector('#hotbar').innerHTML = slots.map((id, index) => {
    const isWeaponSlot = id === 'officialWeapon';
    const weapon = isWeaponSlot ? officialWeapons.find(item => item.id === equippedWeaponId) : null;
    const count = isWeaponSlot ? (weapon ? inv[weapon.id] || 0 : 0) : (inv[id === 'platform' ? 'wood' : id] || 0);
    const icon = isWeaponSlot
      ? (weapon ? '<span class="slot-weapon"></span>' : '<i>⚔️</i>')
      : `<i>${id === 'torch' ? '🔥' : id === 'pick' ? '⛏️' : id === 'sword' ? '⚔️' : id === 'platform' ? '▰' : '🧱'}</i>`;
    const name = weapon?.name || (isWeaponSlot ? '当前官库武器' : itemNames[id]);
    return `<button class="slot ${index === selected ? 'selected' : ''}" data-slot="${index}" title="${name}">${icon}<span>${name}</span><small>${count}</small></button>`;
  }).join('');
  const equippedIndex = officialWeapons.findIndex(item => item.id === equippedWeaponId);
  const slotWeapon = document.querySelector('.slot-weapon');
  if (slotWeapon && equippedIndex >= 0) {
    const thumb = showcaseDisplay(equippedIndex).cloneNode();
    slotWeapon.replaceWith(thumb);
  }
  document.querySelectorAll('[data-slot]').forEach(button => {
    button.onclick = () => {
      selected = +button.dataset.slot;
      refresh();
    };
  });
  const materialOrder = ['dirt', 'stone', 'wood', 'copper', 'crystal', 'brick', 'torch', 'pick', 'sword', 'fang', 'core', 'sigil'];
  const materialEntries = materialOrder
    .filter(id => (inv[id] || 0) > 0)
    .map(id => [id, inv[id]]);
  for (const [id, count] of Object.entries(inv)) {
    if ((count || 0) <= 0 || materialOrder.includes(id) || id.startsWith('weapon')) continue;
    materialEntries.push([id, count]);
  }
  document.querySelector('#materials').innerHTML = materialEntries.length
    ? materialEntries.map(([id, count]) =>
      `<span class="mat-chip"><b>${itemNames[id] || id}</b><small>×${count}</small></span>`).join('')
    : '<span class="mat-empty">背包空空</span>';
  const arsenal = document.querySelector('#arsenal');
  if (!arsenal.dataset.built) {
    arsenal.innerHTML = officialWeapons.map(weapon => {
      return `<button class="arsenal-card ${equippedWeaponId === weapon.id ? 'selected' : ''}" data-weapon-id="${weapon.id}" title="${weapon.name}（${weapon.type === 'gun' ? '枪械' : weapon.type === 'spear' ? '长矛' : '剑'}）">` +
        `<b>${weapon.name}</b><small>${weapon.type === 'gun' ? '枪械' : weapon.type === 'spear' ? '长矛' : '剑'}</small></button>`;
    }).join('');
    arsenal.dataset.built = '1';
    arsenal.querySelectorAll('[data-weapon-id]').forEach(button => button.onclick = () => {
      equippedWeaponId = button.dataset.weaponId;
      selected = 8;
      save();
      refresh();
    });
    officialWeapons.forEach((weapon, index) => {
      const card = arsenal.querySelector(`[data-weapon-id="${weapon.id}"]`);
      card.insertBefore(showcaseDisplay(index), card.firstChild);
    });
  } else {
    officialWeapons.forEach(weapon => {
      const card = arsenal.querySelector(`[data-weapon-id="${weapon.id}"]`);
      if (card) card.classList.toggle('selected', equippedWeaponId === weapon.id);
    });
  }
  document.querySelector('#recipes').innerHTML = recipes.map(recipe => {
    const canCraft = Object.entries(recipe.cost).every(([id, count]) => (inv[id] || 0) >= count);
    const cost = Object.entries(recipe.cost).map(([id, count]) => {
      const have = inv[id] || 0;
      const ok = have >= count;
      return `<span class="${ok ? 'cost-ok' : 'cost-miss'}">${itemNames[id]} ${have}/${count}</span>`;
    }).join(' · ');
    const tip = recipe.tip ? `<em>${recipe.tip}</em>` : '';
    return `<button class="recipe ${canCraft ? 'ready' : 'blocked'}" data-recipe="${recipe.id}" type="button">` +
      `<strong>${recipe.name}</strong>${tip}<small>${cost}</small></button>`;
  }).join('');
  document.querySelectorAll('[data-recipe]').forEach(button => {
    button.onclick = () => craft(button.dataset.recipe);
  });
  if (character) {
    document.querySelector('#character-avatar').src = character.avatar;
    document.querySelector('#character-name').textContent = character.name;
    document.querySelector('#character-mbti').textContent = `${character.mbti} · ${character.title}`;
    document.querySelector('#character-badge').hidden = false;
  }
}

function craft(id) {
  const recipe = recipes.find(item => item.id === id);
  if (!recipe) return;
  if (id === 'sigil' && boss) {
    say('棱壳巨兽仍在战斗中。');
    return;
  }
  if (id === 'sigil' && inv.sigil > 0) {
    say('已有回响符，无需重复合成。');
    return;
  }
  const missing = Object.entries(recipe.cost)
    .filter(([item, count]) => (inv[item] || 0) < count)
    .map(([item, count]) => `${itemNames[item]}还差 ${count - (inv[item] || 0)}`);
  if (missing.length) {
    say(`还不能合成${recipe.name.split('（')[0]}：${missing.join('，')}`);
    return;
  }
  for (const [item, count] of Object.entries(recipe.cost)) inv[item] -= count;
  if (id === 'sigil') {
    inv.sigil = 0;
    const spawn = bossSpawnPosition();
    boss = {
      x: spawn.x, y: spawn.y, hp: 520, max: 520, vx: 0, vy: 0,
      w: 68, h: 62, ground: false, phase: 'rest', timer: 0, touch: 0
    };
    say('回响震动！棱壳巨兽从地下现身！');
  } else {
    inv[id] = (inv[id] || 0) + recipe.out;
    const slotIndex = slots.indexOf(id);
    if (slotIndex >= 0) selected = slotIndex;
    say(`已合成 ${recipe.name}，可在快捷栏使用`);
  }
  refresh();
  save();
}

function setMouseFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) * SW / rect.width;
  mouse.y = (event.clientY - rect.top) * SH / rect.height;
}

function mobileAim() {
  const centerX = Math.floor(player.x / T);
  const centerY = Math.floor(player.y / T);
  for (let distance = 1; distance <= 5; distance++) {
    const tx = centerX + player.face * distance;
    for (const offset of [0, -1, 1]) {
      const ty = centerY + offset;
      if (tile(tx, ty)) {
        mouse.x = tx * T + T / 2 - player.x + SW / 2;
        mouse.y = ty * T + T / 2 - cameraY() + SH / 2;
        return;
      }
    }
  }
  const tx = centerX + player.face;
  mouse.x = tx * T + T / 2 - player.x + SW / 2;
  mouse.y = centerY * T + T / 2 - cameraY() + SH / 2;
}

function mobilePlaceAim() {
  const centerX = Math.floor(player.x / T);
  const centerY = Math.floor(player.y / T);
  for (let distance = 1; distance <= 5; distance++) {
    const tx = centerX + player.face * distance;
    for (const offset of [0, -1, 1]) {
      const ty = centerY + offset;
      const overlapsPlayer = tx * T + T > player.x - player.w / 2 &&
        tx * T < player.x + player.w / 2 &&
        ty * T + T > player.y - player.h / 2 &&
        ty * T < player.y + player.h / 2;
      if (tile(tx, ty) || overlapsPlayer) continue;
      mouse.x = tx * T + T / 2 - player.x + SW / 2;
      mouse.y = ty * T + T / 2 - cameraY() + SH / 2;
      return true;
    }
  }
  return false;
}

function aimEntityUnderCursor() {
  const worldX = mouse.x + player.x - SW / 2;
  const worldY = mouse.y + cameraY() - SH / 2;
  const bodies = [...mobs];
  if (boss) bodies.push(boss);
  let best = null;
  let bestDist = 36;
  for (const body of bodies) {
    const dist = Math.hypot(body.x - worldX, body.y - worldY);
    const radius = Math.max(body.w, body.h) * 0.7 + 10;
    if (dist <= radius && dist < bestDist) {
      best = body;
      bestDist = dist;
    }
  }
  return best;
}

function beginDigOrAttack(event) {
  if (!player || !character) return;
  setMouseFromEvent(event);
  faceTowardMouse();
  const { x: tx, y: ty } = targetTile();
  const type = tile(tx, ty);
  const canDig = type && defs[type] && digReachOk(tx, ty);
  const aimedMob = aimEntityUnderCursor();
  if (aimedMob && (!canDig || Math.hypot(aimedMob.x - player.x, aimedMob.y - player.y) < T * 3.5)) {
    mouse.left = false;
    attack();
    return;
  }
  if (canDig) {
    mouse.left = true;
    if (!mining || mining.x !== tx || mining.y !== ty) mining = { x: tx, y: ty, progress: 0 };
    // 软块点按：首帧直接挖掉，避免“点一下没反应”。
    if (softBlock(type)) breakTile(tx, ty, type);
    return;
  }
  mouse.left = false;
  attack();
}

let lastDigPointerAt = 0;
canvas.addEventListener('mousemove', setMouseFromEvent);
canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  event.preventDefault();
  lastDigPointerAt = performance.now();
  beginDigOrAttack(event);
});
canvas.addEventListener('mousedown', event => {
  // 只处理画布上的点击，避免点背包等按钮时误挖或误攻击。
  // 触屏会先 pointerdown 再合成 mousedown；50ms 内忽略，避免挖一下又误攻击。
  if (event.target !== canvas) return;
  if (event.button === 0) {
    if (performance.now() - lastDigPointerAt < 50) return;
    event.preventDefault();
    beginDigOrAttack(event);
  }
  if (event.button === 2) {
    setMouseFromEvent(event);
    place();
  }
});
window.addEventListener('mouseup', () => {
  if (mouse.left) finishSoftMineOnRelease();
  mouse.left = false;
});
window.addEventListener('pointerup', () => {
  if (mouse.left) finishSoftMineOnRelease();
  mouse.left = false;
});
canvas.addEventListener('contextmenu', event => event.preventDefault());
window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (!keys[key] && [' ', 'w', 'arrowup'].includes(key)) player.buffer = 0.13;
  keys[key] = true;
  if (/^[1-9]$/.test(event.key)) {
    selected = +event.key - 1;
    refresh();
  }
  if (key === 'f') attack();
  if (key === 'i') document.querySelector('#inventory').hidden = !document.querySelector('#inventory').hidden;
  if ([' ', 'arrowleft', 'arrowright', 'arrowup'].includes(key)) event.preventDefault();
});
window.addEventListener('keyup', event => keys[event.key.toLowerCase()] = false);
document.querySelector('#new-world').onclick = () => {
  if (confirm('重新生成会清除本期沙盒存档，确定吗？')) fresh();
};
document.querySelector('#change-character').onclick = () => {
  renderCharacters();
  openCharacterSelect();
};
document.querySelector('#save-world').onclick = () => {
  save();
  say('本期世界已存档。');
};
document.querySelector('#bag-toggle').onclick = () => {
  document.querySelector('#inventory').hidden = !document.querySelector('#inventory').hidden;
};
document.querySelector('#close-panel').onclick = () => document.querySelector('#inventory').hidden = true;
document.querySelectorAll('.touch [data-key]').forEach(button => {
  const key = button.dataset.key;
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    keys[key] = true;
  });
  for (const eventName of ['pointerup', 'pointercancel', 'pointerleave']) {
    button.addEventListener(eventName, () => keys[key] = false);
  }
});
const touchMine = document.querySelector('#touch-mine');
touchMine.addEventListener('pointerdown', event => {
  event.preventDefault();
  mobileAim();
  const { x: tx, y: ty } = targetTile();
  const type = tile(tx, ty);
  mouse.left = true;
  if (type && defs[type] && digReachOk(tx, ty)) {
    mining = { x: tx, y: ty, progress: 0 };
    if (softBlock(type)) breakTile(tx, ty, type);
  }
});
document.querySelector('#touch-place').addEventListener('pointerdown', event => {
  event.preventDefault();
  if (mobilePlaceAim()) place();
});
for (const eventName of ['pointerup', 'pointercancel', 'pointerleave']) {
  touchMine.addEventListener(eventName, () => mouse.left = false);
}
document.querySelector('#touch-hit').onclick = () => {
  // 触屏没有准星时，默认打角色面朝方向。
  mouse.x = SW / 2 + player.face * 48;
  mouse.y = SH / 2;
  attack();
};
setInterval(() => {
  if (player) save();
}, 12000);
load();
renderCharacters();
refresh();
requestAnimationFrame(frame);
