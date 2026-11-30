/* 沐沐积木武器库 · 角色战场预览 v2
   只读引用 sandbox-phase1 已裁切立绘，不修改沙盒 game.js / art。
   不提交、不替换线上 index.html / 战场页 / admin.html / en/ / game.html。 */
(function () {
  'use strict';

  const ART_BASE = 'sandbox-phase1/art/cropped/';
  const AVATAR = (mbti) => '../assets/characters/' + mbti.toLowerCase() + '-avatar.webp';

  const ROSTER = [
    { name: '炎之统帅', mbti: 'ENTJ', title: '指挥官', group: 'NT', weapon: 'sword', primary: '#c0392b', secondary: '#e74c3c', accent: '#ff6b35', confirmed: true, motion: 'full' },
    { name: '暗影军师', mbti: 'INTJ', title: '建筑师', group: 'NT', weapon: 'sword', primary: '#2c3e50', secondary: '#34495e', accent: '#7f8c8d', confirmed: false, motion: 'full' },
    { name: '机械奇才', mbti: 'INTP', title: '逻辑学家', group: 'NT', weapon: 'gun', primary: '#2980b9', secondary: '#3498db', accent: '#1abc9c', confirmed: false, motion: 'full' },
    { name: '诡雷策士', mbti: 'ENTP', title: '辩论家', group: 'NT', weapon: 'gun', primary: '#8e44ad', secondary: '#9b59b6', accent: '#e67e22', confirmed: false, motion: 'full' },
    { name: '辉光导师', mbti: 'ENFJ', title: '主人公', group: 'NF', weapon: 'sword', primary: '#27ae60', secondary: '#2ecc71', accent: '#f1c40f', confirmed: true, motion: 'full' },
    { name: '月影先知', mbti: 'INFJ', title: '提倡者', group: 'NF', weapon: 'spear', primary: '#1a5276', secondary: '#2980b9', accent: '#d4af37', confirmed: true, motion: 'full' },
    { name: '光之咏者', mbti: 'INFP', title: '调停者', group: 'NF', weapon: 'spear', primary: '#e8da5e', secondary: '#f1c40f', accent: '#e74c3c', confirmed: true, motion: 'full' },
    { name: '星火游侠', mbti: 'ENFP', title: '竞选者', group: 'NF', weapon: 'gun', primary: '#d35400', secondary: '#e67e22', accent: '#f39c12', confirmed: true, motion: 'idle' },
    { name: '检查员', mbti: 'ISTJ', title: '检查员', group: 'SJ', weapon: 'sword', primary: '#1e3a5f', secondary: '#3d5a80', accent: '#5aa7ff', confirmed: false, motion: 'idle' },
    { name: '坚盾卫士', mbti: 'ISFJ', title: '守卫者', group: 'SJ', weapon: 'spear', primary: '#5b6c5d', secondary: '#7d9b7e', accent: '#c9a96e', confirmed: false, motion: 'idle' },
    { name: '钢铁督军', mbti: 'ESTJ', title: '总经理', group: 'SJ', weapon: 'gun', primary: '#4a4a4a', secondary: '#6e6e6e', accent: '#c0392b', confirmed: false, motion: 'idle' },
    { name: '暖心护使', mbti: 'ESFJ', title: '执政官', group: 'SJ', weapon: 'spear', primary: '#e67e73', secondary: '#f5a9a0', accent: '#d4af37', confirmed: false, motion: 'idle' },
    { name: '孤狼猎手', mbti: 'ISTP', title: '鉴赏家', group: 'SP', weapon: 'gun', primary: '#3d3d3d', secondary: '#555555', accent: '#e74c3c', confirmed: false, motion: 'idle' },
    { name: '绯焰艺者', mbti: 'ISFP', title: '探险家', group: 'SP', weapon: 'sword', primary: '#c0392b', secondary: '#e74c3c', accent: '#f39c12', confirmed: false, motion: 'idle' },
    { name: '雷霆先锋', mbti: 'ESTP', title: '企业家', group: 'SP', weapon: 'gun', primary: '#d4ac0d', secondary: '#f1c40f', accent: '#e67e22', confirmed: false, motion: 'idle' },
    { name: '烈阳舞者', mbti: 'ESFP', title: '表演者', group: 'SP', weapon: 'sword', primary: '#e67e22', secondary: '#f39c12', accent: '#d35400', confirmed: false, motion: 'idle' }
  ].map((item, i) => Object.assign({ id: i + 1, avatar: AVATAR(item.mbti) }, item));

  /* 与沙盒已接入动作帧文件名一致；不把 ENFP 的未完成动作组挂上。 */
  const ACTION_FRAMES = {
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

  const IDLE_SUFFIX = { entj: '-v2', intj: '-v2', intp: '-v2', enfp: '-v2', istj: '-v2' };

  const GROUPS = [
    { id: 'NT', title: 'NT 阵营 · 策略', blurb: '以分析推进战场。' },
    { id: 'NF', title: 'NF 阵营 · 理想', blurb: '以共鸣守住灯光。' },
    { id: 'SJ', title: 'SJ 阵营 · 秩序', blurb: '待机立绘可出战，动作帧尚未接入。' },
    { id: 'SP', title: 'SP 阵营 · 行动', blurb: '待机立绘可出战，动作帧尚未接入。' }
  ];

  const TRAINING = {
    mudbug: { id: 'mudbug', kind: 'monster', name: '泥壳虫', title: '试炼怪', mbti: '', weapon: 'claw', avatar: ART_BASE + 'mudbug-side.png', art: 'mudbug-side.png', hp: 90, w: 168, h: 80, speed: 95, damage: 9, color: '#c37c50' },
    grassblob: { id: 'grassblob', kind: 'monster', name: '草团兽', title: '试炼怪', mbti: '', weapon: 'claw', avatar: ART_BASE + 'grassblob-side.png', art: 'grassblob-side.png', hp: 72, w: 120, h: 120, speed: 125, damage: 8, color: '#77a76b' }
  };

  const VIEW_W = 1280;
  const VIEW_H = 720;
  const WORLD_W = 2200;
  const GROUND = 598;
  const GRAVITY = 2100;
  const MOVE = 300;
  const JUMP = 780;
  const CHAR_H = 176;
  const ACCEL_GROUND = 2400;
  const ACCEL_AIR = 1560;
  const FRICTION_GROUND = 2100;
  const FRICTION_AIR = 360;
  const COYOTE_TIME = 0.10;
  const JUMP_BUFFER = 0.12;
  const DROP_THROUGH = 0.18;

  const $ = (s) => document.querySelector(s);
  const state = { player: null, enemy: null };
  const keys = Object.create(null);
  let raf = 0;
  let battle = null;
  let battleGen = 0;

  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function weaponLabel(w) {
    return w === 'sword' ? '剑' : w === 'gun' ? '枪' : w === 'spear' ? '长矛' : '试炼';
  }

  function motionLabel(ch) {
    if (ch.mbti === 'ENFP') return { cls: 'idle', text: '仅待机 · 动作组未接入' };
    if (ch.motion === 'full') return { cls: 'full', text: '完整动作' };
    return { cls: 'idle', text: '仅待机立绘' };
  }

  function idleSrc(mbti) {
    const key = mbti.toLowerCase();
    return ART_BASE + 'char-' + key + '-idle-right' + (IDLE_SUFFIX[key] || '') + '.png';
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(() => resolve(img)).catch(() => resolve(img));
        } else {
          resolve(img);
        }
      };
      img.onerror = () => resolve(img);
      img.src = src;
    });
  }

  function renderRoster() {
    const root = $('#roster');
    root.innerHTML = GROUPS.map((group) => {
      const cards = ROSTER.filter((c) => c.group === group.id).map((c) => {
        const motion = motionLabel(c);
        const badges = [
          '<span class="badge ' + motion.cls + '">' + motion.text + '</span>',
          c.confirmed ? '<span class="badge ok">官网已亮相</span>' : ''
        ].join('');
        return (
          '<button type="button" class="fighter-card" data-id="' + c.id + '" aria-label="选择 ' + escapeHTML(c.name) + '">' +
            '<div class="stage"><img src="' + escapeHTML(c.avatar) + '" alt="" width="256" height="256" loading="lazy"></div>' +
            '<div class="nm">' + escapeHTML(c.name) + '</div>' +
            '<div class="mb">' + escapeHTML(c.mbti) + ' · ' + escapeHTML(c.title) + ' · ' + weaponLabel(c.weapon) + '</div>' +
            '<div class="badges">' + badges + '</div>' +
          '</button>'
        );
      }).join('');
      return '<section class="group-block"><h2>' + group.title + '</h2><p>' + group.blurb + '</p><div class="fighter-grid">' + cards + '</div></section>';
    }).join('');
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('.fighter-card');
      if (!btn) return;
      const fighter = ROSTER.find((x) => String(x.id) === btn.dataset.id);
      if (!fighter) return;
      if (!state.player || (state.player && state.enemy)) {
        state.player = fighter;
        state.enemy = null;
      } else if (state.player.id === fighter.id) {
        return;
      } else {
        state.enemy = fighter;
      }
      renderPicks();
    });
  }

  function fillSlot(el, unit, emptyTitle, emptySub) {
    if (!unit) {
      el.classList.remove('is-filled');
      el.innerHTML = '<div class="ph">' + emptyTitle + '</div><b>' + emptySub + '</b><span>点卡片或试炼按钮</span>';
      return;
    }
    el.classList.add('is-filled');
    const meta = unit.kind === 'monster'
      ? '试炼怪 · 沙盒敌方立绘'
      : unit.mbti + ' · ' + unit.title + ' · ' + weaponLabel(unit.weapon);
    el.innerHTML = '<img src="' + escapeHTML(unit.avatar) + '" alt="' + escapeHTML(unit.name) + '"><div><b>' +
      escapeHTML(unit.name) + '</b><span>' + escapeHTML(meta) + '</span></div>';
  }

  function renderPicks() {
    fillSlot($('#slot-player'), state.player, '我方', '先选自己出战的战士');
    fillSlot($('#slot-enemy'), state.enemy, '对手', '再选对手或试炼怪');
    document.querySelectorAll('.fighter-card').forEach((btn) => {
      const id = Number(btn.dataset.id);
      btn.classList.toggle('is-player', !!(state.player && state.player.id === id));
      btn.classList.toggle('is-enemy', !!(state.enemy && state.enemy.kind !== 'monster' && state.enemy.id === id));
    });
    const ready = !!state.player;
    $('#btn-enter').disabled = !ready;
    $('#btn-train-mud').disabled = !ready;
    $('#btn-train-grass').disabled = !ready;
    const hint = $('#select-hint');
    if (!state.player) {
      hint.textContent = '先点一位战士作为我方。完整动作已接入的角色，战场里可走、跳、挥击。';
    } else if (!state.enemy) {
      hint.textContent = '已选 ' + state.player.name + '。再选一位对手，或直接进入战场（默认泥壳虫试炼）。星火游侠仅使用待机帧。';
    } else {
      hint.textContent = state.player.name + ' 对阵 ' + state.enemy.name + '。点「进入战场」后会留在本页开打，不会跳回首页。';
    }
  }

  function readyImages(img) {
    return !!(img && img.complete && img.naturalWidth);
  }

  function collectBattleSources(player, enemy) {
    const srcs = {
      grass: ART_BASE + 'terrain-01.png',
      dirt: ART_BASE + 'terrain-02.png',
      stone: ART_BASE + 'terrain-03.png',
      brick: ART_BASE + 'terrain-09.png',
      wall: ART_BASE + 'wall-stone.png'
    };
    function addCharacter(ch, prefix) {
      srcs[prefix + 'idle'] = idleSrc(ch.mbti);
      const frames = ch.motion === 'full' ? ACTION_FRAMES[ch.mbti.toLowerCase()] : null;
      if (!frames) return;
      frames.walk.forEach((p, i) => { srcs[prefix + 'walk' + i] = ART_BASE + p; });
      frames.jump.forEach((p, i) => { srcs[prefix + 'jump' + i] = ART_BASE + p; });
      frames.swing.forEach((p, i) => { srcs[prefix + 'swing' + i] = ART_BASE + p; });
    }
    addCharacter(player, 'p-');
    if (enemy.kind === 'monster') {
      srcs['e-art'] = ART_BASE + enemy.art;
    } else {
      addCharacter(enemy, 'e-');
    }
    return srcs;
  }

  async function loadSet(srcs, onProgress) {
    const keys = Object.keys(srcs);
    const images = {};
    let done = 0;
    await Promise.all(keys.map(async (key) => {
      images[key] = await loadImage(srcs[key]);
      done += 1;
      onProgress(done / keys.length);
    }));
    return images;
  }

  function makeFighter(unit, side, images) {
    const isMonster = unit.kind === 'monster';
    const prefix = side === 'player' ? 'p-' : 'e-';
    const walk = [];
    const jump = [];
    const swing = [];
    if (!isMonster && unit.motion === 'full') {
      for (let i = 0; i < 4; i += 1) walk.push(images[prefix + 'walk' + i]);
      for (let i = 0; i < 2; i += 1) jump.push(images[prefix + 'jump' + i]);
      for (let i = 0; i < 3; i += 1) swing.push(images[prefix + 'swing' + i]);
    }
    const h = isMonster ? unit.h : CHAR_H;
    const w = isMonster ? unit.w : Math.round(CHAR_H * 0.52);
    return {
      unit,
      side,
      isMonster,
      x: side === 'player' ? 560 : 900,
      y: GROUND - h / 2,
      vx: 0,
      vy: 0,
      w,
      h,
      face: side === 'player' ? 1 : -1,
      ground: true,
      hp: isMonster ? unit.hp : 100,
      maxHp: isMonster ? unit.hp : 100,
      invuln: 0,
      attack: 0,
      attackCd: 0,
      anim: 0,
      idle: isMonster ? images['e-art'] : images[prefix + 'idle'],
      walk,
      jump,
      swing,
      weapon: unit.weapon,
      color: unit.color || unit.primary,
      damage: isMonster ? unit.damage : (unit.weapon === 'gun' ? 10 : 14),
      coyote: COYOTE_TIME,
      jumpBuffer: 0,
      jumpHeld: false,
      onPlatform: false,
      dropThrough: 0
    };
  }

  function currentFrame(f) {
    if (f.attack > 0 && f.swing.length && f.weapon !== 'gun') {
      const elapsed = 0.28 - f.attack;
      return f.swing[Math.min(f.swing.length - 1, Math.floor(elapsed / (0.28 / f.swing.length)))];
    }
    if (!f.ground && f.jump.length) return f.jump[f.vy < 0 ? 0 : 1];
    if (f.ground && Math.abs(f.vx) > 20 && f.walk.length) {
      return f.walk[Math.floor(f.anim * 9) % f.walk.length];
    }
    return f.idle;
  }

  function drawSprite(ctx, img, f, camX, fallback) {
    const x = f.x - camX;
    const y = f.y;
    ctx.save();
    if (f.invuln > 0 && Math.floor(f.invuln * 14) % 2) ctx.globalAlpha = 0.55;
    ctx.translate(x, y);
    ctx.scale(f.face, 1);
    if (readyImages(img)) {
      const height = f.h;
      const width = height * img.naturalWidth / img.naturalHeight;
      ctx.drawImage(img, -width / 2, -height / 2, width, height);
    } else {
      ctx.fillStyle = fallback;
      ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function tileImage(ctx, img, x, y, size) {
    if (readyImages(img)) ctx.drawImage(img, x, y, size, size);
    else {
      ctx.fillStyle = '#7d5a3a';
      ctx.fillRect(x, y, size, size);
    }
  }

  function drawWorld(ctx, images, camX, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#7ec8f8');
    sky.addColorStop(0.45, '#c8e9ff');
    sky.addColorStop(0.72, '#e7f4c8');
    sky.addColorStop(1, '#9ec36a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.fillStyle = 'rgba(255, 236, 170, 0.95)';
    ctx.beginPath();
    ctx.arc(1060, 118, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 18; i += 1) {
      const wx = i * 140 - (camX * 0.25) % 140;
      tileImage(ctx, images.wall, wx, 310, 160);
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 420 + t * 8) - camX * 0.15) % (VIEW_W + 200) - 80;
      ctx.beginPath();
      ctx.arc(cx, 80 + i * 16, 28, 0, Math.PI * 2);
      ctx.arc(cx + 30, 88 + i * 10, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    const tile = 56;
    const groundTop = GROUND;
    for (let wx = Math.floor(camX / tile) * tile; wx < camX + VIEW_W + tile; wx += tile) {
      tileImage(ctx, images.grass, wx - camX, groundTop - 8, tile);
      tileImage(ctx, images.dirt, wx - camX, groundTop - 8 + tile, tile);
      tileImage(ctx, images.dirt, wx - camX, groundTop - 8 + tile * 2, tile);
      tileImage(ctx, images.stone, wx - camX, groundTop - 8 + tile * 3, tile);
    }

    const platforms = WORLD_PLATFORMS;
    platforms.forEach((p) => {
      for (let x = 0; x < p.w; x += tile) {
        tileImage(ctx, images.brick, p.x + x - camX, p.y, Math.min(tile, p.w - x));
      }
    });
    return platforms;
  }

  const WORLD_PLATFORMS = [
    { x: 700, y: 430, w: 280 },
    { x: 1280, y: 390, w: 240 }
  ];

  function approach(value, target, rate) {
    if (rate <= 0) return value;
    if (value < target) return Math.min(target, value + rate);
    return Math.max(target, value - rate);
  }

  function applyHorizontal(f, input, dt, maxSpeed) {
    const cap = maxSpeed == null ? MOVE : maxSpeed;
    const accel = f.ground ? ACCEL_GROUND : ACCEL_AIR;
    const friction = f.ground ? FRICTION_GROUND : FRICTION_AIR;
    if (input !== 0) {
      f.face = input;
      if (Math.sign(f.vx) === input && Math.abs(f.vx) > cap) {
        f.vx = approach(f.vx, input * cap, friction * dt);
      } else {
        f.vx = approach(f.vx, input * cap, accel * dt);
      }
    } else {
      f.vx = approach(f.vx, 0, friction * dt);
    }
  }

  function startJump(f, speed) {
    f.vy = -speed;
    f.ground = false;
    f.onPlatform = false;
    f.coyote = 0;
    f.jumpBuffer = 0;
  }

  function applyJumpInput(f, jump, down) {
    const jumpPressed = jump && !f.jumpHeld;
    f.jumpHeld = jump;
    if (jumpPressed) f.jumpBuffer = JUMP_BUFFER;
    if (down && jump && f.onPlatform) {
      f.dropThrough = DROP_THROUGH;
      f.ground = false;
      f.onPlatform = false;
      f.coyote = 0;
      f.jumpBuffer = 0;
      if (f.vy < 80) f.vy = 80;
      return 'drop';
    }
    if ((f.ground || f.coyote > 0) && (f.jumpBuffer > 0 || (jump && f.ground))) {
      startJump(f, JUMP);
      return 'jump';
    }
    return null;
  }

  function moveBody(f, dt, platforms) {
    if (f.dropThrough > 0) f.dropThrough = Math.max(0, f.dropThrough - dt);
    if (f.jumpBuffer > 0) f.jumpBuffer = Math.max(0, f.jumpBuffer - dt);

    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    const halfW = f.w * 0.35;
    if (f.x < 80 + halfW) { f.x = 80 + halfW; f.vx = 0; }
    if (f.x > WORLD_W - 80 - halfW) { f.x = WORLD_W - 80 - halfW; f.vx = 0; }

    f.ground = false;
    f.onPlatform = false;
    const feet = f.y + f.h / 2;
    if (f.vy >= 0 && feet >= GROUND) {
      f.y = GROUND - f.h / 2;
      f.vy = 0;
      f.ground = true;
    }
    if (f.vy >= 0 && f.dropThrough <= 0) {
      for (const plat of platforms) {
        const onX = f.x + halfW > plat.x && f.x - halfW < plat.x + plat.w;
        const top = plat.y;
        if (onX && feet >= top && feet <= top + 28 + f.vy * dt + 8 && (f.y - f.vy * dt) + f.h / 2 <= top + 6) {
          f.y = top - f.h / 2;
          f.vy = 0;
          f.ground = true;
          f.onPlatform = true;
        }
      }
    }
    if (f.ground) f.coyote = COYOTE_TIME;
    else f.coyote = Math.max(0, (f.coyote || 0) - dt);
  }

  function tryAttack(f) {
    if (f.attackCd > 0 || f.hp <= 0) return;
    f.attack = 0.28;
    f.attackCd = f.weapon === 'gun' ? 0.48 : 0.42;
  }

  function spawnShot(battle, f) {
    battle.shots.push({
      x: f.x + f.face * (f.w * 0.45),
      y: f.y - 8,
      vx: f.face * 620,
      face: f.face,
      from: f.side,
      life: 0.9,
      damage: f.damage
    });
  }

  function hitTarget(target, dmg, dir, battle) {
    if (target.hp <= 0 || target.invuln > 0) return;
    target.hp = Math.max(0, target.hp - dmg);
    target.invuln = 0.45;
    target.vx += dir * 220;
    target.vy = Math.min(target.vy, -180);
    battle.flashes.push({ x: target.x, y: target.y - target.h * 0.2, life: 0.2, color: '#fff3b0' });
  }

  function overlapMelee(a, b) {
    const range = a.weapon === 'spear' ? 130 : 100;
    const dx = (b.x - a.x) * a.face;
    const dy = Math.abs(b.y - a.y);
    return dx > 10 && dx < range + b.w * 0.3 && dy < (a.h + b.h) * 0.38;
  }

  function rectHit(sh, t) {
    return Math.abs(sh.x - t.x) < t.w * 0.35 && Math.abs(sh.y - t.y) < t.h * 0.42;
  }

  function controlPlayer(p, dt) {
    const left = keys.ArrowLeft || keys.KeyA;
    const right = keys.ArrowRight || keys.KeyD;
    const jump = !!(keys.ArrowUp || keys.KeyW || keys.Space);
    const down = !!(keys.ArrowDown || keys.KeyS);
    const atk = keys.KeyJ || keys.KeyK;
    let input = 0;
    if (left && !right) input = -1;
    else if (right && !left) input = 1;
    applyHorizontal(p, input, dt, MOVE);
    applyJumpInput(p, jump, down);
    if (atk) tryAttack(p);
    p.anim += dt;
  }

  function controlAI(e, p, dt) {
    if (e.hp <= 0 || p.hp <= 0) { applyHorizontal(e, 0, dt, MOVE); return; }
    const dx = p.x - e.x;
    e.face = dx >= 0 ? 1 : -1;
    const dist = Math.abs(dx);
    const range = e.isMonster ? 70 : (e.weapon === 'gun' ? 280 : 110);
    let input = 0;
    let cap = MOVE;
    if (dist > range) {
      input = e.face;
      cap = e.isMonster ? e.unit.speed : MOVE * 0.78;
    } else if (dist < 50 && !e.isMonster && e.weapon === 'gun') {
      input = -e.face;
      cap = MOVE * 0.5;
    } else {
      tryAttack(e);
    }
    applyHorizontal(e, input, dt, cap);
    if (p.y + 40 < e.y && (e.ground || e.coyote > 0) && dist < 260 && Math.random() < 0.012) {
      startJump(e, JUMP * 0.92);
    }
    e.anim += dt;
  }

  function setHudControls(player) {
    const el = $('#hud-controls');
    if (!el) return;
    if (player && player.motion === 'full') {
      el.textContent = 'A / D 或方向键移动 · W / ↑ / 空格跳跃 · ↓ / S + 跳 下砖台 · J / K / 点击攻击';
    } else {
      el.textContent = '本局仅待机立绘，可移动；没有走、跳、挥的动作帧';
    }
  }

  function resetHud(player, enemy) {
    const dash = '—';
    const pName = player ? player.name : dash;
    const eName = enemy ? enemy.name : dash;
    $('#hud-player-name').textContent = pName;
    $('#hud-player-meta').textContent = player ? (player.mbti ? (player.mbti + ' · ' + player.title) : player.title) : dash;
    if (player && player.avatar) {
      $('#hud-player-avatar').src = player.avatar;
      $('#hud-player-avatar').alt = pName;
    } else {
      $('#hud-player-avatar').removeAttribute('src');
      $('#hud-player-avatar').alt = '';
    }
    $('#hud-enemy-name').textContent = eName;
    $('#hud-enemy-meta').textContent = enemy ? (enemy.mbti ? (enemy.mbti + ' · ' + enemy.title) : enemy.title) : dash;
    if (enemy && enemy.avatar) {
      $('#hud-enemy-avatar').src = enemy.avatar;
      $('#hud-enemy-avatar').alt = eName;
    } else {
      $('#hud-enemy-avatar').removeAttribute('src');
      $('#hud-enemy-avatar').alt = '';
    }
    $('#hud-player-hp').style.width = '100%';
    $('#hud-enemy-hp').style.width = '100%';
    $('#hud-round').textContent = player && enemy ? (player.name + '  vs  ' + enemy.name) : '积木战场';
    setHudControls(player);
  }

  function clearArena() {
    const canvas = $('#arena');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function updateHud(b) {
    const p = b.player;
    const e = b.enemy;
    $('#hud-player-name').textContent = p.unit.name;
    $('#hud-player-meta').textContent = p.unit.mbti ? (p.unit.mbti + ' · ' + p.unit.title) : p.unit.title;
    $('#hud-player-avatar').src = p.unit.avatar;
    $('#hud-player-avatar').alt = p.unit.name;
    $('#hud-enemy-name').textContent = e.unit.name;
    $('#hud-enemy-meta').textContent = e.unit.mbti ? (e.unit.mbti + ' · ' + e.unit.title) : e.unit.title;
    $('#hud-enemy-avatar').src = e.unit.avatar;
    $('#hud-enemy-avatar').alt = e.unit.name;
    $('#hud-player-hp').style.width = Math.max(0, p.hp / p.maxHp * 100) + '%';
    $('#hud-enemy-hp').style.width = Math.max(0, e.hp / e.maxHp * 100) + '%';
  }

  function endBattle(b, winner) {
    if (b.over) return;
    b.over = true;
    const card = $('#result');
    card.hidden = false;
    $('#btn-retry').hidden = false;
    if (winner === 'player') {
      $('#result-kicker').textContent = '本局结束';
      $('#result-title').textContent = '胜利';
      $('#result-text').textContent = b.player.unit.name + ' 赢下了这场预览对打。可再战，或返回换人。';
    } else if (winner === 'enemy') {
      $('#result-kicker').textContent = '本局结束';
      $('#result-title').textContent = '再来一次';
      $('#result-text').textContent = b.enemy.unit.name + ' 守住了场地。这是预览战场，可直接再战。';
    } else {
      $('#result-kicker').textContent = '本局结束';
      $('#result-title').textContent = '同时倒下';
      $('#result-text').textContent = '两边一起倒下了。换人再打，或用同一组再来一局。';
    }
  }

  function loop(b, now) {
    if (!b.running) return;
    const dt = b.live ? Math.min(0.033, (now - b.last) / 1000) : 0;
    b.last = now;
    if (b.live) b.time += dt;
    const p = b.player;
    const e = b.enemy;

    if (!b.live) {
      p.vx = 0;
      e.vx = 0;
    } else if (!b.over) {
      controlPlayer(p, dt);
      controlAI(e, p, dt);
    } else {
      p.vx *= 0.9;
      e.vx *= 0.9;
    }

    [p, e].forEach((f) => {
      if (f.attack > 0) {
        const before = f.attack;
        f.attack -= dt;
        if (f.weapon === 'gun' && before > 0.18 && f.attack <= 0.18 && !f.shotThis) {
          f.shotThis = true;
          spawnShot(b, f);
        }
        if (f.weapon !== 'gun' && before > 0.16 && f.attack <= 0.16 && !f.shotThis) {
          f.shotThis = true;
          const other = f.side === 'player' ? e : p;
          if (overlapMelee(f, other)) hitTarget(other, f.damage, f.face, b);
        }
        if (f.attack <= 0) { f.attack = 0; f.shotThis = false; }
      }
      if (f.attackCd > 0) f.attackCd -= dt;
      if (f.invuln > 0) f.invuln -= dt;
      moveBody(f, dt, b.platforms);
    });

    b.shots = b.shots.filter((sh) => {
      sh.x += sh.vx * dt;
      sh.life -= dt;
      const target = sh.from === 'player' ? e : p;
      if (rectHit(sh, target)) {
        hitTarget(target, sh.damage, sh.face, b);
        return false;
      }
      return sh.life > 0 && sh.x > 0 && sh.x < WORLD_W;
    });

    b.flashes = b.flashes.filter((fl) => {
      fl.life -= dt;
      return fl.life > 0;
    });

    if (!b.over) {
      if (p.hp <= 0 && e.hp <= 0) endBattle(b, 'draw');
      else if (e.hp <= 0) endBattle(b, 'player');
      else if (p.hp <= 0) endBattle(b, 'enemy');
    }

    const mid = (p.x + e.x) / 2;
    b.camX += ((Math.max(0, Math.min(WORLD_W - VIEW_W, mid - VIEW_W / 2))) - b.camX) * Math.min(1, dt * 6);

    const ctx = b.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    b.platforms = drawWorld(ctx, b.images, b.camX, b.time);
    drawSprite(ctx, currentFrame(e), e, b.camX, e.color);
    drawSprite(ctx, currentFrame(p), p, b.camX, p.color);

    b.shots.forEach((sh) => {
      ctx.fillStyle = sh.from === 'player' ? '#a6fff0' : '#ffd36a';
      ctx.beginPath();
      ctx.arc(sh.x - b.camX, sh.y, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    b.flashes.forEach((fl) => {
      ctx.globalAlpha = fl.life / 0.2;
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      ctx.arc(fl.x - b.camX, fl.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    if (!b.over) {
      [p, e].forEach((f) => {
        if (f.attack > 0 && f.weapon !== 'gun') {
          ctx.save();
          ctx.strokeStyle = f.unit.accent || '#f8e58e';
          ctx.lineWidth = 4;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.arc(f.x - b.camX, f.y, f.weapon === 'spear' ? 78 : 58, f.face > 0 ? -0.9 : Math.PI - 0.2, f.face > 0 ? 0.9 : Math.PI + 0.9);
          ctx.stroke();
          ctx.restore();
        }
      });
    }

    updateHud(b);
    if (b.live) raf = requestAnimationFrame((t) => loop(b, t));
  }

  async function startBattle(player, enemy) {
    stopBattle();
    const gen = ++battleGen;
    $('#select-screen').hidden = true;
    $('#select-screen').classList.remove('is-active');
    $('#battle-screen').hidden = false;
    document.body.classList.add('is-battling');
    $('#result').hidden = true;
    $('#btn-retry').hidden = true;
    resetHud(player, enemy);
    $('#loading').hidden = false;
    $('#load-bar').style.width = '0%';

    const srcs = collectBattleSources(player, enemy);
    const images = await loadSet(srcs, (p) => {
      if (gen === battleGen) $('#load-bar').style.width = Math.round(p * 100) + '%';
    });
    if (gen !== battleGen) return;

    const canvas = $('#arena');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    const b = {
      running: true,
      live: false,
      over: false,
      last: performance.now(),
      time: 0,
      ctx,
      images,
      shots: [],
      flashes: [],
      platforms: WORLD_PLATFORMS.slice(),
      camX: Math.max(0, Math.min(WORLD_W - VIEW_W, ((560 + 900) / 2) - VIEW_W / 2)),
      player: makeFighter(player, 'player', images),
      enemy: makeFighter(enemy, 'enemy', images)
    };
    battle = b;
    updateHud(b);
    raf = requestAnimationFrame((t) => {
      b.last = t;
      loop(b, t);
      if (gen !== battleGen || battle !== b) return;
      $('#loading').hidden = true;
      raf = requestAnimationFrame((t2) => {
        if (gen !== battleGen || battle !== b) return;
        b.last = t2;
        b.live = true;
        loop(b, t2);
      });
    });
  }

  function stopBattle() {
    battleGen += 1;
    if (battle) battle.running = false;
    battle = null;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clearArena();
  }

  function backToSelect() {
    stopBattle();
    $('#battle-screen').hidden = true;
    $('#loading').hidden = true;
    $('#result').hidden = true;
    $('#select-screen').hidden = false;
    $('#select-screen').classList.add('is-active');
    document.body.classList.remove('is-battling');
  }

  function enterWith(enemy) {
    if (!state.player) return;
    const foe = enemy || state.enemy || TRAINING.mudbug;
    state.enemy = foe;
    renderPicks();
    startBattle(state.player, foe);
  }

  function bind() {
    $('#btn-enter').addEventListener('click', () => enterWith(state.enemy || TRAINING.mudbug));
    $('#btn-train-mud').addEventListener('click', () => enterWith(TRAINING.mudbug));
    $('#btn-train-grass').addEventListener('click', () => enterWith(TRAINING.grassblob));
    $('#btn-clear').addEventListener('click', () => { state.player = null; state.enemy = null; renderPicks(); });
    $('#btn-back').addEventListener('click', backToSelect);
    $('#btn-retry').addEventListener('click', () => enterWith(state.enemy));
    $('#btn-rematch').addEventListener('click', () => enterWith(state.enemy));
    $('#btn-reselect').addEventListener('click', backToSelect);

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK'].includes(e.code)) {
        keys[e.code] = true;
        if ($('#battle-screen').hidden === false) e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    const canvas = $('#arena');
    canvas.addEventListener('pointerdown', (ev) => {
      if (!battle || battle.over) return;
      const rect = canvas.getBoundingClientRect();
      const x = (ev.clientX - rect.left) / rect.width * VIEW_W;
      const worldX = x + battle.camX;
      if (worldX >= battle.player.x) battle.player.face = 1;
      else battle.player.face = -1;
      tryAttack(battle.player);
    });

    const pad = $('#touch-pad');
    pad.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      keys[btn.dataset.key] = true;
      e.preventDefault();
    });
    pad.addEventListener('pointerup', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      keys[btn.dataset.key] = false;
    });
    pad.addEventListener('pointerleave', () => {
      keys.ArrowLeft = keys.ArrowRight = keys.ArrowUp = keys.KeyJ = false;
    });
  }

  if (typeof document !== 'undefined') {
    renderRoster();
    renderPicks();
    bind();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      WORLD_W,
      GROUND,
      GRAVITY,
      MOVE,
      JUMP,
      CHAR_H,
      ACCEL_GROUND,
      ACCEL_AIR,
      FRICTION_GROUND,
      FRICTION_AIR,
      COYOTE_TIME,
      JUMP_BUFFER,
      DROP_THROUGH,
      WORLD_PLATFORMS,
      approach,
      applyHorizontal,
      startJump,
      applyJumpInput,
      moveBody,
      makeBody: function (overrides) {
        const h = CHAR_H;
        const w = Math.round(CHAR_H * 0.52);
        return Object.assign({
          x: 560,
          y: GROUND - h / 2,
          vx: 0,
          vy: 0,
          w,
          h,
          face: 1,
          ground: true,
          coyote: COYOTE_TIME,
          jumpBuffer: 0,
          jumpHeld: false,
          onPlatform: false,
          dropThrough: 0
        }, overrides || {});
      }
    };
  }
})();
