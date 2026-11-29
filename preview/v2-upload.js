/* V2 上传页：复用线上公开云端模式（待审插入 + 配额只读 + 推广证明）
 * 浏览器去背景只辅助估算属性；原始照片和无损缩略图交站长，AI 精修默认关闭。 */
(function () {
  'use strict';
  const CLOUD = window.MUMU_SUPABASE || {};
  const AUTO = window.MumuAutoCutout || null;
  const UPLOAD_COUNT_KEY = 'mumu_local_upload_count';
  const PROMO_TOKEN_KEY = 'mumu_promo_client_token';
  const PROMO_BONUS_KEY = 'mumu_promo_bonus_slots';
  const state = {
    type: 'sword',
    pending: null,
    freePerIp: 50,
    bonusRule: 10,
    bonusSlots: 0
  };

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }
  function cloudBase() { return String(CLOUD.url || '').replace(/\/+$/, ''); }
  function cloudEnabled() { return !!(CLOUD.enabled && CLOUD.url && CLOUD.anonKey); }
  function headers(extra) {
    return Object.assign({
      apikey: CLOUD.anonKey,
      Authorization: 'Bearer ' + CLOUD.anonKey
    }, extra || {});
  }
  function status(text, tone) {
    const el = $('#status');
    if (!el) return;
    el.textContent = text || '';
    el.dataset.tone = tone || '';
  }
  function typeLabel(t) { return t === 'sword' ? '剑刃' : t === 'gun' ? '枪械' : '长柄'; }
  function typeEmoji(t) { return t === 'sword' ? '🗡️' : t === 'gun' ? '🔫' : '🔱'; }
  const volatileLocal = new Map();
  function readLocal(key) { try { return localStorage.getItem(key) || volatileLocal.get(key) || null; } catch { return volatileLocal.get(key) || null; } }
  function writeLocal(key,value) { volatileLocal.set(key,String(value)); try { localStorage.setItem(key,String(value)); } catch {} }
  function getLocalUploadCount() { return Math.max(0, Number(readLocal(UPLOAD_COUNT_KEY) || 0) || 0); }
  function getBonusSlots() { return Math.max(0, Number(readLocal(PROMO_BONUS_KEY) || 0) || 0); }
  function getAllowance() {
    if (!cloudEnabled()) return 1;
    return Math.max(0, Number(state.freePerIp || 50) + getBonusSlots());
  }
  function limitReached() { return getLocalUploadCount() >= getAllowance(); }
  function markUsed() {
    writeLocal(UPLOAD_COUNT_KEY, String(getLocalUploadCount() + 1));
  }
  function getPromotionToken() {
    let token = readLocal(PROMO_TOKEN_KEY);
    if (!token) {
      token = 'mumu-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
      writeLocal(PROMO_TOKEN_KEY, token);
    }
    return token;
  }
  function refreshQuotaUI() {
    $('#qFree').textContent = String(state.freePerIp);
    $('#qBonusRule').textContent = '+' + String(state.bonusRule);
    const used = getLocalUploadCount();
    const allow = getAllowance();
    $('#qUsed').textContent = used + ' / ' + allow;
    $('#qHint').textContent = cloudEnabled()
      ? (limitReached() ? '名额已用完，可提交推广证明换名额' : '本机参考次数，不等于云端保管额度或身份配额')
      : '当前按本机规则计算，先限 1 件';
    const submit = $('#submitBtn');
    if (submit) submit.disabled = !!state.submitting || !!state.submission?.reviewReceiptPending || limitReached() || !state.pending;
    for (const id of ['fileInput','clearBtn']) { const el=$('#'+id); if(el)el.disabled=!!state.submitting; }
    for(const id of ['weaponName','creatorName','skillName','desc','shareProof']){const el=$('#'+id);if(el)el.readOnly=!!state.submission;}
    $$('.type-chip').forEach(el=>{el.disabled=!!state.submission;});
    $('#previewPane')?.setAttribute('aria-busy',String(!!state.submitting));
  }

  async function loadQuotaRules() {
    if (!cloudEnabled()) {
      state.freePerIp = 1;
      state.bonusRule = 10;
      refreshQuotaUI();
      return;
    }
    try {
      const res = await fetch(cloudBase() + '/rest/v1/upload_quota_rules?id=eq.default&select=free_per_ip,bonus_per_approved_promotion', { headers: headers() });
      if (res.ok) {
        const rows = await res.json();
        if (rows && rows[0]) {
          state.freePerIp = Number(rows[0].free_per_ip || 50);
          state.bonusRule = Number(rows[0].bonus_per_approved_promotion || 10);
        }
      }
    } catch (e) {}
    try {
      const res = await fetch(cloudBase() + '/rest/v1/rpc/check_promotion_bonus', {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ input_client_token: getPromotionToken() })
      });
      if (res.ok) {
        const rows = await res.json();
        const info = rows && rows[0];
        if (info && Number(info.approved_bonus) >= 0) {
          writeLocal(PROMO_BONUS_KEY, String(Number(info.approved_bonus) || 0));
        }
      }
    } catch (e) {}
    refreshQuotaUI();
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片无法识别'));
        img.onload = () => {
          const max = 900;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/png');
          resolve({ dataUrl, width: img.width, height: img.height });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl).split(',');
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/webp';
    const bin = atob(parts[1] || '');
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function guessTypeFromName(name) {
    const n = String(name || '').toLowerCase();
    if (/枪|炮|弩|blaster|gun|rifle/.test(n)) return 'gun';
    if (/矛|戟|枪头|spear|trident|lance/.test(n)) return 'spear';
    return 'sword';
  }

  function setType(t, fromUser) {
    state.type = t;
    $$('.type-chip').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.type === t ? 'true' : 'false'));
    const skill = $('#skillName');
    if (skill && !skill.value.trim()) skill.placeholder = typeEmoji(t) + ' 积木闪光连击';
    // 玩家手动改种类：攻击/防御/暴击跟着种类重新算（积木数不变）
    if (fromUser && state.pending && state.pending.metrics && AUTO) {
      const next = AUTO.analyzeBrickWeaponFromMetrics(state.pending.metrics, t, state.pending.profile);
      state.pending.analysis = buildAnalysis(next, state.pending.cutoutReport, t, state.pending.profile);
      renderStats(state.pending.analysis, t);
    }
  }

  function buildAnalysis(a, report, t, profile) {
    report = report || {};
    return {
      pieceCount: a.pieceCount,
      aiPower: a.aiPower,
      defense: a.defense,
      crit: a.crit,
      complexity: a.complexity,
      balance: a.balance,
      colorCount: a.colorCount,
      confidence: a.confidence,
      shape: a.shape,
      rarity: a.rarity,
      detected_type: profile ? profile.type : t,
      chosen_type: t,
      tags: ['玩家原创上传'].concat(a.tags || []),
      cutoutMode: report.ok ? 'auto_browser' : 'auto_failed_original',
      auto_cutout: {
        ok: !!report.ok,
        reason: report.reason || '',
        bg_kind: report.bgKind || '',
        coverage: report.coverage || 0,
        halo_removed_px: report.haloRemoved || 0,
        version: 'v1'
      },
      admin_refinement_required: true
    };
  }

  function renderStats(a, t) {
    const board = $('#statBoard');
    if (!board) return;
    board.hidden = false;
    $('#statType').textContent = typeEmoji(t) + ' ' + typeLabel(t);
    $('#statPieces').textContent = '约 ' + a.pieceCount + ' 颗';
    $('#statAtk').textContent = String(a.aiPower);
    $('#statDef').textContent = String(a.defense);
    $('#statCrit').textContent = Math.round(Number(a.crit || 0) * 100) + '%';
    $('#statRarity').textContent = a.rarity || '—';
    const conf = $('#statConf');
    const c = Number(a.confidence || 0);
    conf.textContent = '识别把握 ' + c + '%';
    conf.dataset.tone = c >= 72 ? '' : 'warn';
    $('#statFoot').textContent = c >= 72
      ? '数字按去背景后武器的大小、颜色和形状估算，审核时站长可能会微调。'
      : '这张图种类不太好认，可以在右边手动选一下种类，属性会跟着重新算。';
  }

  function nextFrame() {
    return new Promise(r => (window.requestAnimationFrame ? requestAnimationFrame(() => setTimeout(r, 0)) : setTimeout(r, 16)));
  }

  async function onFile(file) {
    if (!file || state.submitting) return;
    if (limitReached()) {
      status('这个浏览器的上传名额已用完。可先提交推广证明换名额。', 'warn');
      return;
    }
    if (!['image/png','image/jpeg','image/webp'].includes(file.type)) { status('请选择 PNG、JPEG 或 WebP 图片。', 'warn'); return; }
    if (file.size > 8 * 1024 * 1024) { status('图片太大了，请选择 8MB 以内的图片。', 'warn'); return; }
    state.pending = null; state.submission = null; refreshQuotaUI();
    status('正在读取原照；稍后只做属性估算，不会自动生成 AI 图片…');
    const token = {};
    state.job = token;
    try {
      const packed = AUTO ? await AUTO.loadFileToCanvas(file, 900) : await compressImage(file);
      if (state.job !== token) return;
      const originalUrl = packed.canvas ? packed.canvas.toDataURL('image/png') : packed.dataUrl;
      $('#dropEmpty').style.display = 'none';
      $('#previewPane').classList.add('is-on');
      $('#imgOriginal').src = originalUrl;
      $('#imgSubmit').src = originalUrl;
      const tile = $('#imgSubmit').closest('.preview-tile');
      if (tile) tile.classList.add('is-busy');
      status('正在自动去背景、估算属性…');
      await nextFrame();

      let cut = null, est = null;
      if (AUTO && packed.canvas) {
        cut = AUTO.autoCutoutCanvas(packed.canvas);
        // 去背景成功就按透明图估算；没成功按原图估算，至少种类和大概数值还能给
        est = AUTO.analyzeCanvas(cut.report.ok ? cut.canvas : packed.canvas, file);
      }
      if (state.job !== token) return;
      if (tile) tile.classList.remove('is-busy');

      const ok = !!(cut && cut.report.ok);
      const t = est ? est.type : guessTypeFromName(file.name);
      const analysis = est
        ? buildAnalysis(est.analysis, cut && cut.report, t, est.profile)
        : { pieceCount: 24, aiPower: 120, defense: 86, crit: 0.14, confidence: 60, tags: ['玩家原创上传'], admin_refinement_required: true, cutoutMode: 'auto_unavailable' };
      state.pending = {
        img: originalUrl,
        imgMime: 'image/png',
        imgExt: 'png',
        originalFile: file,
        originalImg: originalUrl,
        cutoutOk: ok,
        cutoutReport: cut ? cut.report : null,
        metrics: est ? est.analysis.metrics : null,
        profile: est ? est.profile : null,
        t,
        analysis
      };
      setType(t);
      $('#imgSubmit').src = state.pending.img;
      $('#cutoutLabel').textContent = '提交原图 · 待站长精修';
      const note = $('#reviewNote');
      note.textContent = '原始照片会完整保留；本机去背景只用于属性估算，不作为成品。站长可按需启用 AI 镂空与橱窗配图，公开前还要人工审核。';
      note.dataset.tone = '';
      status('原图已准备好。填好名字和介绍即可提交待审，不会自动产生 AI 费用。', 'good');
      renderStats(analysis, t);
      refreshQuotaUI();
    } catch (err) {
      const tile = $('#imgSubmit') && $('#imgSubmit').closest('.preview-tile');
      if (tile) tile.classList.remove('is-busy');
      status((err && err.message) || '图片处理失败，请换一张试试。', 'bad');
    }
  }

  function clearFile() {
    state.pending = null;
    state.submission = null;
    state.job = null;
    const board = $('#statBoard');
    if (board) board.hidden = true;
    $('#fileInput').value = '';
    $('#dropEmpty').style.display = '';
    $('#previewPane').classList.remove('is-on');
    status('请选一张平放拍摄的照片。选好后估算属性，原图提交待审；AI 精修由站长按需开启。');
    refreshQuotaUI();
  }

  async function saveToCloud(item) {
    const bucket = CLOUD.imageBucket || 'mumu-weapon-images';
    const table = CLOUD.weaponsTable || 'weapons';
    if (item.completedRow) return item.completedRow;
    if (!item.originalFile) throw new Error('原始照片丢失，请重新选图再提交。');
    const allowed = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
    const originalExt = allowed[item.originalFile.type];
    if (!originalExt) throw new Error('请使用 PNG、JPEG 或 WebP 照片。');
    const receipt=item.uploadReceipt||(item.uploadReceipt={nonce:crypto.randomUUID()});
    const originalBucket='mumu-weapon-originals';
    const originalPath='original-weapon-'+item.i+'-'+receipt.nonce+'.'+originalExt;
    const imagePath='weapon-'+item.i+'-'+receipt.nonce+'.png';
    async function uploadOnce(target,path,body,mime) {
      const r=await fetch(cloudBase()+'/storage/v1/object/'+encodeURIComponent(target)+'/'+encodeURIComponent(path),{
        method:'POST',headers:headers({'Content-Type':mime,'x-upsert':'false'}),body,redirect:'error',signal:AbortSignal.timeout(60000)
      });
      if(r.ok)return;
      let duplicate=r.status===409;
      if(!duplicate){try{const e=await r.json();duplicate=String(e.statusCode)==='409'&&e.error==='Duplicate';}catch{}}
      // Reuses this in-memory immutable nonce after a lost response; never overwrites an existing object.
      if(!duplicate)throw new Error(target===originalBucket?'原始照片保存失败（保管未开通或今日原图保管已满），未提交审核。':'照片副本保存失败；原文件已保留，点提交可继续，不必重新选图。');
    }
    if(!receipt.originalDone){
      status('1 / 3 正在保管原始照片（不生成、不计 AI 费用）…');
      await uploadOnce(originalBucket,originalPath,item.originalFile,item.originalFile.type);receipt.originalDone=true;
    }
    if(!receipt.photoDone){
      status('2 / 3 正在保存无 EXIF 的照片副本；浏览器抠图不会作为成品…');
      const blob=dataUrlToBlob(item.img);
      if(blob.type!=='image/png')throw new Error('需要 PNG 处理副本，请重新选图。');
      await uploadOnce(bucket,imagePath,blob,'image/png');receipt.photoDone=true;
    }
    const imageUrl=cloudBase()+'/storage/v1/object/public/'+encodeURIComponent(bucket)+'/'+encodeURIComponent(imagePath);
    const originalUrl=imageUrl;
    const analysis = Object.assign({}, item.analysis || {}, {
      original_image_url: originalUrl,
      original_file_path: originalPath,
      ai_input_url: imageUrl,
      auto_cutout_image_url: '',
      refinement_status: 'awaiting_station_owner',
      refinement_auto_queue: false,
      refined_image_url: '',
      admin_refinement_required: true
    });
    delete analysis.metrics;
    const row = {
      id: String(item.i),
      name: item.n,
      type: item.t,
      label: item.l,
      description: item.d,
      features: item.f,
      skill: item.s,
      fx: item.fx,
      creator: item.creator,
      image_url: originalUrl,
      defense: item.def.df,
      crit: item.def.cr,
      piece_count: item.pieceCount || 0,
      ai_power: item.aiPower || 100,
      analysis,
      status: 'pending',
      share_proof: item.shareProof || ''
    };
    status('3 / 3 正在交给站长审核；不会自动上架或自动计费…');
    const insertRes = await fetch(cloudBase() + '/rest/v1/' + encodeURIComponent(table), {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      redirect:'error',signal:AbortSignal.timeout(20000),
      body: JSON.stringify(row)
    });
    if (insertRes.status===409) {
      item.reviewReceiptPending=true;
      throw new Error('已存在相同编号，可能上次已提交成功；为保护待审隐私不能匿名读回确认。请勿重复交图，站长可用参考号 '+item.i+' 核对。');
    }
    if (!insertRes.ok) throw new Error('待审记录未确认（HTTP '+insertRes.status+'）。原文件已保留；保持当前页面，再点提交可继续同一件，不会重复上传。');
    item.completedRow=row;
    return row;
  }

  async function submitWeapon() {
    if (state.submitting || state.submission?.reviewReceiptPending || !state.pending || limitReached()) return;
    const name = ($('#weaponName').value.trim() || '未命名积木武器').slice(0, 20);
    const creator = ($('#creatorName').value.trim() || '匿名创造者').slice(0, 16);
    const t = state.type || state.pending.t;
    const skill = ($('#skillName').value.trim() || (typeEmoji(t) + ' 积木闪光连击')).slice(0, 22);
    const desc = ($('#desc').value.trim() || '由玩家上传的原创积木武器，等待站长审核。').slice(0, 90);
    const shareProof = $('#shareProof').value.trim().slice(0, 180);
    const analysis = state.pending.analysis || {};
    // Keep numeric IDs compatible with the existing live consumers, but avoid same-millisecond collisions.
    const id = state.submission?.i || Date.now()*1000+(crypto.getRandomValues(new Uint32Array(1))[0]%1000);
    const item = state.submission || {
      i: id,
      n: name,
      t,
      l: typeLabel(t),
      d: desc,
      f: ['玩家原创上传', '自动识别：' + typeLabel(t), 'AI战力：' + (analysis.aiPower || 120), '约 ' + (analysis.pieceCount || 24) + ' 颗积木', '创造者：' + creator],
      s: skill,
      fx: typeEmoji(t),
      creator,
      shareProof,
      img: state.pending.img,
      imgMime: state.pending.imgMime,
      originalImg: state.pending.originalImg,
      originalFile: state.pending.originalFile,
      cutoutOk: !!state.pending.cutoutOk,
      def: { df: analysis.defense || 86, cr: analysis.crit || 0.14 },
      pieceCount: analysis.pieceCount || 24,
      aiPower: analysis.aiPower || 120,
      analysis
    };
    state.submission = item;
    if (!cloudEnabled()) { status('暂时无法提交审核，原图仍留在这里，未扣本机次数。', 'warn'); return; }
    state.submitting = true;
    refreshQuotaUI();
    try {
      const savedRow = await saveToCloud(item);
      if (typeof window.dispatchEvent === 'function') window.dispatchEvent(new CustomEvent('mumu:pending-weapon', { detail: { weaponId: savedRow.id } }));
      markUsed();
      clearFile();
      status('已提交审核：' + name + '。原照已保管，通过后才上架；成品图处理尚待云端回执接通。', 'good');
    } catch (err) {
      status((err && err.message) || '网络中断，可能已保管原图。保持本页，再点提交可继续同一件；请勿重新选图重复上传。', 'bad');
    } finally {
      state.submitting = false;
      refreshQuotaUI();
    }
  }

  async function submitPromo() {
    if (!cloudEnabled()) {
      status('暂时无法提交推广证明，请稍后再试。', 'warn');
      return;
    }
    const creator = ($('#creatorName').value.trim() || '匿名创造者').slice(0, 16);
    const proof = $('#shareProof').value.trim();
    if (!proof) {
      status('先在“推广证明”里填写分享链接、平台账号或截图说明。', 'warn');
      return;
    }
    try {
      status('正在提交推广证明，等待站长审核…');
      const res = await fetch(cloudBase() + '/rest/v1/promotion_submissions', {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({
          creator,
          proof: proof.slice(0, 180),
          status: 'pending',
          bonus_slots: Number(state.bonusRule || 10),
          client_token: getPromotionToken()
        })
      });
      if (!res.ok) {
        let msg = '推广证明提交失败：' + res.status;
        try { const j = await res.json(); msg = j.message || msg; } catch (e) {}
        throw new Error(msg);
      }
      status('推广证明已提交。审核通过后会增加上传名额。', 'good');
    } catch (err) {
      status((err && err.message) || '提交失败', 'bad');
    }
  }

  function bind() {
    $$('.type-chip').forEach(btn => btn.addEventListener('click', () => setType(btn.dataset.type, true)));
    $('#fileInput').addEventListener('change', e => onFile(e.target.files && e.target.files[0]));
    const stage = $('#dropStage');
    stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('is-over'); });
    stage.addEventListener('dragleave', () => stage.classList.remove('is-over'));
    stage.addEventListener('drop', e => {
      e.preventDefault();
      stage.classList.remove('is-over');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      onFile(file);
    });
    $('#clearBtn').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if(!state.submitting)clearFile(); });
    $('#submitBtn').addEventListener('click', () => submitWeapon());
    $('#promoBtn').addEventListener('click', () => submitPromo());
  }

  bind();
  loadQuotaRules();
  if (!cloudEnabled()) status('当前为展示小样，不能提交；不会扣次数或产生 AI 费用。', 'warn');
})();
