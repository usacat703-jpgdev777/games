'use strict';

/* ============================================================
   CONFIGURATION
   ============================================================ */
const CONFIG = {
  WIDTH: 480,
  HEIGHT: 800,
  GRAVITY: 0.15,
  PLAYER_SPEED: 5.5,
  PLAYER_WIDTH: 44,
  PLAYER_HEIGHT: 44,
  COIN_SIZE: 28,
  BOMB_SIZE: 34,
  MAX_PARTICLES: 200,
  SPAWN_INTERVAL_BASE: 45,
  SPAWN_INTERVAL_MIN: 12,
  COMBO_TIMEOUT: 150,
  COMBO_MULTIPLIER: 1.5,
  LIVES: 3,
};

const DIFFICULTY = {
  easy:   { speed: 0.7, spawnRate: 0.7, bombChance: 0.15, scoreMult: 1 },
  medium: { speed: 1.0, spawnRate: 1.0, bombChance: 0.30, scoreMult: 1.5 },
  hard:   { speed: 1.4, spawnRate: 1.5, bombChance: 0.45, scoreMult: 2.5 },
};

const ACHIEVEMENTS = [
  { id: 'first_coin',  name: 'First Coin',   desc: 'Collect your first coin',         icon: '&#9733;', check: s => s.totalCoins >= 1 },
  { id: 'coin_hunter', name: 'Coin Hunter',  desc: 'Collect 100 coins',                icon: '&#9733;', check: s => s.totalCoins >= 100 },
  { id: 'coin_master', name: 'Coin Master',  desc: 'Collect 500 coins',                icon: '&#9733;', check: s => s.totalCoins >= 500 },
  { id: 'combo_5',     name: 'Combo King',   desc: 'Reach 5x combo',                   icon: '&#9889;', check: s => s.maxCombo >= 5 },
  { id: 'combo_10',    name: 'Combo God',    desc: 'Reach 10x combo',                  icon: '&#9889;', check: s => s.maxCombo >= 10 },
  { id: 'score_1000',  name: 'Century',      desc: 'Score 1000 points',                icon: '&#127942;', check: s => s.bestScore >= 1000 },
  { id: 'score_5000',  name: 'High Roller',  desc: 'Score 5000 points',                icon: '&#127942;', check: s => s.bestScore >= 5000 },
  { id: 'score_10000', name: 'Legend',       desc: 'Score 10000 points',               icon: '&#127942;', check: s => s.bestScore >= 10000 },
  { id: 'survivor',    name: 'Survivor',     desc: 'Survive 60 seconds',               icon: '&#9201;', check: s => s.bestTime >= 60 },
  { id: 'marathon',    name: 'Marathon',     desc: 'Survive 120 seconds',              icon: '&#9201;', check: s => s.bestTime >= 120 },
  { id: 'hard_win',    name: 'Hard Mode',    desc: 'Score 2000 on Hard',               icon: '&#128170;', check: s => s.hardScore >= 2000 },
  { id: 'daily_3',     name: 'Dedicated',    desc: 'Claim 3 daily rewards',            icon: '&#128176;', check: s => s.dailyCount >= 3 },
];

/* ============================================================
   SOUND MANAGER
   ============================================================ */
class SoundManager {
  constructor() {
    this.enabled = localStorage.getItem('coinrush_sound') !== 'off';
    this.loaded = {};
    this.ctx = null;
    this.bgm = null;
    this.volume = 0.5;
    this._initAudioCtx();
  }

  _initAudioCtx() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (_) { this.ctx = null; }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  /* Generate all sounds procedurally — no external files needed */
  preload(cb) {
    const total = 5;
    let done = 0;
    const tick = () => { done++; if (cb) cb(done, total); };

    // create and "decode" each sound
    this.loaded.click = this._genClick();
    tick();
    this.loaded.coin = this._genCoin();
    tick();
    this.loaded.bomb = this._genBomb();
    tick();
    this.loaded.gameover = this._genGameOver();
    tick();
    this.loaded.bgmusic = this._genBGM();
    tick();
  }

  /* Procedural audio generators — each returns a float32 ArrayBuffer */
  _generateTone(freq, duration, type, gain, ramp) {
    const sr = 44100;
    const len = Math.floor(sr * duration);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const envelope = ramp ? Math.min(1, (len - i) / (sr * ramp)) : 1;
      let sample = 0;
      if (type === 'sine') sample = Math.sin(2 * Math.PI * freq * t);
      else if (type === 'square') sample = Math.sign(Math.sin(2 * Math.PI * freq * t));
      else if (type === 'sawtooth') sample = 2 * ((freq * t) % 1) - 1;
      else if (type === 'noise') sample = Math.random() * 2 - 1;
      data[i] = sample * gain * envelope;
    }
    return buf;
  }

  _genClick() {
    const sr = 44100, len = Math.floor(sr * 0.08);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.max(0, 1 - t / 0.08);
      d[i] = Math.sin(2 * Math.PI * 800 * t) * env * 0.3 +
             Math.sin(2 * Math.PI * 1200 * t) * env * 0.15;
    }
    return buf;
  }

  _genCoin() {
    const sr = 44100, len = Math.floor(sr * 0.2);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.max(0, 1 - t / 0.2);
      const freq = 1200 + t * 4000;
      d[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.25 +
             Math.sin(2 * Math.PI * (freq + 200) * t) * env * 0.12;
    }
    return buf;
  }

  _genBomb() {
    const sr = 44100, len = Math.floor(sr * 0.6);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.max(0, 1 - t / 0.6);
      const mod = Math.sin(2 * Math.PI * 30 * t) * 0.5 + 0.5;
      d[i] = (Math.random() * 2 - 1) * env * 0.4 * mod;
    }
    return buf;
  }

  _genGameOver() {
    const sr = 44100, len = Math.floor(sr * 0.8);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.max(0, 1 - t / 0.8);
      const freq = 400 - t * 300;
      d[i] = (Math.sin(2 * Math.PI * freq * t) * 0.3 +
              Math.random() * 0.15) * env;
    }
    return buf;
  }

  _genBGM() {
    const sr = 44100;
    const dur = 4;
    const len = Math.floor(sr * dur);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const notes = [130.81, 164.81, 196.00, 220.00, 261.63, 220.00, 196.00, 164.81];
    const noteLen = len / notes.length;
    for (let i = 0; i < len; i++) {
      const noteIdx = Math.floor(i / noteLen);
      const freq = notes[noteIdx % notes.length];
      const t = i / sr;
      const localT = (i % noteLen) / noteLen;
      const env = Math.max(0, 1 - localT) * 0.5 + 0.5;
      const env2 = Math.sin(localT * Math.PI);
      d[i] = (Math.sin(2 * Math.PI * freq * t) * 0.08 * env2 +
              Math.sin(2 * Math.PI * freq * 2 * t) * 0.03 * env2) * 0.4;
    }
    return buf;
  }

  play(name) {
    if (!this.enabled || !this.ctx || !this.loaded[name]) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.loaded[name];
    const gain = this.ctx.createGain();
    gain.gain.value = (name === 'bgmusic') ? 0.3 : 0.5;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    if (name === 'bgmusic') {
      src.loop = true;
      if (this.bgm) try { this.bgm.stop(); } catch (_) {}
      this.bgm = src;
      this.bgmGain = gain;
    }
    src.start(0);
  }

  stopBGM() {
    if (this.bgm) { try { this.bgm.stop(); } catch (_) {} this.bgm = null; }
  }

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem('coinrush_sound', this.enabled ? 'on' : 'off');
    if (!this.enabled) this.stopBGM();
    return this.enabled;
  }
}

/* ============================================================
   ACHIEVEMENT MANAGER
   ============================================================ */
class AchievementManager {
  constructor() {
    this.data = JSON.parse(localStorage.getItem('coinrush_achievements') || '{}');
    this.justUnlocked = null;
  }

  isUnlocked(id) { return !!this.data[id]; }

  unlock(id) {
    if (this.data[id]) return false;
    this.data[id] = { unlockedAt: Date.now() };
    localStorage.setItem('coinrush_achievements', JSON.stringify(this.data));
    this.justUnlocked = ACHIEVEMENTS.find(a => a.id === id);
    return true;
  }

  checkAll(stats) {
    for (const ach of ACHIEVEMENTS) {
      if (!this.isUnlocked(ach.id) && ach.check(stats)) {
        this.unlock(ach.id);
      }
    }
  }

  getUnlockedCount() {
    return Object.keys(this.data).length;
  }

  getAll() {
    return ACHIEVEMENTS.map(a => ({ ...a, unlocked: this.isUnlocked(a.id) }));
  }
}

/* ============================================================
   DAILY REWARD
   ============================================================ */
class DailyReward {
  constructor() {
    this.data = JSON.parse(localStorage.getItem('coinrush_daily') || '{}');
    this._today = new Date().toDateString();
  }

  canClaim() {
    return this.data.date !== this._today;
  }

  claim() {
    if (!this.canClaim()) return null;
    const rewards = [100, 200, 300, 500, 750, 1000, 2000];
    const streak = this.data.date && new Date(this.data.date).toDateString() ===
      new Date(Date.now() - 86400000).toDateString() ? (this.data.streak || 0) + 1 : 1;
    const idx = Math.min(streak - 1, rewards.length - 1);
    const bonus = rewards[idx];
    this.data = { date: this._today, streak, total: (this.data.total || 0) + 1 };
    localStorage.setItem('coinrush_daily', JSON.stringify(this.data));
    return { bonus, streak, day: idx + 1 };
  }

  getStreak() { return this.data.streak || 0; }
  getTotal() { return this.data.total || 0; }
}

/* ============================================================
   PARTICLE SYSTEM
   ============================================================ */
class Particle {
  constructor() { this.reset(); }
  reset() {
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.life = 0; this.maxLife = 0; this.size = 0;
    this.color = '#fff'; this.alive = false;
    this.type = 'circle';
  }
}

class ParticlePool {
  constructor(max) {
    this.pool = Array.from({ length: max }, () => new Particle());
    this.index = 0;
  }

  emit(x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.index % this.pool.length];
      this.index = (this.index + 1) % this.pool.length;
      p.x = x; p.y = y;
      p.vx = (opts.vx || 0) + (Math.random() - 0.5) * (opts.spread || 4);
      p.vy = (opts.vy || 0) + (Math.random() - 0.5) * (opts.spread || 4) - (opts.upward || 2);
      p.life = p.maxLife = opts.life || 40;
      p.size = opts.size || (2 + Math.random() * 3);
      p.color = opts.color || '#00e5ff';
      p.alive = true;
      p.type = opts.type || 'circle';
    }
  }

  update() {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.vy += CONFIG.GRAVITY;
      p.life--;
      if (p.life <= 0) p.alive = false;
    }
  }

  draw(ctx) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      const alpha = Math.min(1, p.life / p.maxLife * 1.2);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.size * 2;
      if (p.type === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

/* ============================================================
   SCORE POPUP
   ============================================================ */
class ScorePopup {
  constructor() {
    this.items = [];
  }

  add(x, y, text, color = '#ffd700') {
    this.items.push({ x, y, text, color, life: 50, vy: -2.5 });
  }

  update() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const s = this.items[i];
      s.y += s.vy;
      s.vy *= 0.95;
      s.life--;
      if (s.life <= 0) this.items.splice(i, 1);
    }
  }

  draw(ctx) {
    for (const s of this.items) {
      const alpha = Math.min(1, s.life / 20);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.font = 'bold 20px Orbitron, monospace';
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 10;
      ctx.textAlign = 'center';
      ctx.fillText(s.text, s.x, s.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

/* ============================================================
   GAME ENTITIES
   ============================================================ */
class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.w = CONFIG.PLAYER_WIDTH;
    this.h = CONFIG.PLAYER_HEIGHT;
    this.vx = 0;
    this.speed = CONFIG.PLAYER_SPEED;
    this.glow = 0;
  }

  update() {
    this.x += this.vx;
    this.x = Math.max(this.w / 2, Math.min(CONFIG.WIDTH - this.w / 2, this.x));
    this.vx *= 0.85;
    this.glow = Math.max(0, this.glow - 0.05);
  }

  draw(ctx) {
    const cx = this.x, cy = this.y;
    ctx.save();

    /* glow */
    if (this.glow > 0) {
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = this.glow * 30;
    }

    /* body */
    const grad = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy, this.w / 1.6);
    grad.addColorStop(0, '#4dd0e1');
    grad.addColorStop(0.6, '#00acc1');
    grad.addColorStop(1, '#006064');
    ctx.fillStyle = grad;

    ctx.beginPath();
    const r = this.w / 2;
    const segs = 20;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.85;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    /* eyes */
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 5, 5, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 6, cy - 4, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 8, cy - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();

    /* mouth */
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 8, 0.1, Math.PI - 0.1);
    ctx.stroke();

    ctx.restore();
  }

  getRect() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }
}

class FallingEntity {
  constructor(x, y, size, type) {
    this.x = x; this.y = y;
    this.size = size;
    this.type = type;
    this.speed = 1.5 + Math.random() * 1.5;
    this.wobble = Math.random() * Math.PI * 2;
    this.alive = true;
    this.rotation = 0;
    this.rotSpeed = (Math.random() - 0.5) * 0.05;
  }

  update(speedMult) {
    this.y += this.speed * speedMult;
    this.wobble += 0.03;
    this.x += Math.sin(this.wobble) * 0.3;
    this.rotation += this.rotSpeed;
    if (this.y > CONFIG.HEIGHT + 50) this.alive = false;
  }

  getRect() {
    const s = this.size;
    return { x: this.x - s / 2, y: this.y - s / 2, w: s, h: s };
  }
}

class Coin extends FallingEntity {
  constructor(x, y) {
    super(x, y, CONFIG.COIN_SIZE, 'coin');
  }

  draw(ctx) {
    if (!this.alive) return;
    const cx = this.x, cy = this.y, r = this.size / 2;
    ctx.save();

    ctx.translate(cx, cy);
    ctx.rotate(this.rotation);

    /* glow */
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 15;

    /* outer ring */
    const g = ctx.createRadialGradient(0, -1, 1, 0, 0, r);
    g.addColorStop(0, '#fff5a0');
    g.addColorStop(0.5, '#ffd700');
    g.addColorStop(1, '#b8860b');
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    /* inner ring */
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffed4a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
    ctx.fill();

    /* $ sign */
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold ' + (r * 0.9) + 'px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);

    ctx.restore();
  }
}

class Bomb extends FallingEntity {
  constructor(x, y) {
    super(x, y, CONFIG.BOMB_SIZE, 'bomb');
  }

  draw(ctx) {
    if (!this.alive) return;
    const cx = this.x, cy = this.y, r = this.size / 2;
    ctx.save();

    ctx.translate(cx, cy);
    ctx.rotate(this.rotation);

    /* glow */
    ctx.shadowColor = '#ff3b3b';
    ctx.shadowBlur = 20;

    /* body */
    const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, r);
    g.addColorStop(0, '#666');
    g.addColorStop(0.5, '#333');
    g.addColorStop(1, '#111');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    /* fuse */
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(3, -r + 2);
    ctx.quadraticCurveTo(14, -r - 6, 10, -r + 8);
    ctx.stroke();

    /* spark */
    ctx.shadowColor = '#ff6600';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff6600';
    const spark = Math.sin(Date.now() * 0.02) * 0.3 + 0.7;
    ctx.beginPath();
    ctx.arc(10 + Math.sin(Date.now() * 0.01) * 2, -r + 8 + Math.cos(Date.now() * 0.015) * 2, 3 * spark, 0, Math.PI * 2);
    ctx.fill();

    /* X mark */
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff3b3b';
    ctx.lineWidth = 2;
    const s = r * 0.4;
    ctx.beginPath();
    ctx.moveTo(-s, -s); ctx.lineTo(s, s);
    ctx.moveTo(s, -s); ctx.lineTo(-s, s);
    ctx.stroke();

    ctx.restore();
  }
}

/* ============================================================
   UI MANAGER (HUD + screens)
   ============================================================ */
class UIManager {
  constructor() {
    this.elements = {};
    this._cache();
  }

  _cache() {
    const get = id => document.getElementById(id);
    this.elements = {
      loadingScreen: get('loading-screen'),
      loaderBar: get('loader-bar'),
      loaderText: get('loader-text'),
      loaderPercent: get('loader-percent'),
      mainMenu: get('main-menu'),
      instructionsScreen: get('instructions-screen'),
      pauseScreen: get('pause-screen'),
      gameoverScreen: get('gameover-screen'),
      dailyRewardScreen: get('daily-reward-screen'),
      scoreDisplay: get('score-display'),
      comboDisplay: get('combo-display'),
      fpsCounter: get('fps-counter'),
      highScoreDisplay: get('high-score-display'),
      goScore: get('go-score'),
      goCoins: get('go-coins'),
      goCombo: get('go-combo'),
      newHighscore: get('new-highscore'),
      achievementUnlock: get('achievement-unlock'),
      dailyContent: get('daily-content'),
      soundBtn: get('sound-btn'),
    };
  }

  showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    if (screenId) document.getElementById(screenId).classList.remove('hidden');
  }

  updateHUD(score, combo) {
    this.elements.scoreDisplay.textContent = Math.floor(score);
    this.elements.comboDisplay.textContent = 'x' + combo.toFixed(1);
  }

  updateFPS(fps) {
    this.elements.fpsCounter.textContent = fps;
  }

  showGameOver(score, coins, combo, isNewHigh, achievement) {
    this.elements.goScore.textContent = Math.floor(score);
    this.elements.goCoins.textContent = coins;
    this.elements.goCombo.textContent = 'x' + combo.toFixed(1);
    this.elements.newHighscore.classList.toggle('hidden', !isNewHigh);
    const achEl = this.elements.achievementUnlock;
    if (achievement) {
      achEl.classList.remove('hidden');
      achEl.innerHTML = achievement.icon + ' ' + achievement.name + ' Unlocked!';
    } else {
      achEl.classList.add('hidden');
    }
    this.showScreen('gameover-screen');
  }

  updateHighScore(val) {
    this.elements.highScoreDisplay.textContent = Math.floor(val);
  }

  updateSoundBtn(enabled) {
    this.elements.soundBtn.textContent = enabled ? '\uD83D\uDD0A' : '\uD83D\uDD07';
  }

  updateLoader(progress, text) {
    this.elements.loaderBar.style.width = progress + '%';
    this.elements.loaderPercent.textContent = Math.floor(progress) + '%';
    if (text) this.elements.loaderText.textContent = text;
  }

  hideLoading() {
    this.elements.loadingScreen.classList.add('hidden');
  }

  showDaily(daily, canClaim) {
    const c = this.elements.dailyContent;
    if (canClaim) {
      c.innerHTML = '<div style="margin-bottom:12px;color:rgba(255,255,255,0.6)">Day ' + (daily.getStreak() + 1) +
        ' of streak</div><button class="menu-btn daily-reward-btn" id="claim-daily-btn">CLAIM REWARD</button>';
    } else {
      c.innerHTML = '<div class="daily-claimed">Reward claimed! Come back tomorrow.</div>';
    }
    this.showScreen('daily-reward-screen');
  }
}

/* ============================================================
   SCREEN SHAKE
   ============================================================ */
class ScreenShake {
  constructor() {
    this.x = 0; this.y = 0; this.intensity = 0;
  }

  trigger(intensity = 8) { this.intensity = intensity; }

  update() {
    if (this.intensity > 0) {
      this.x = (Math.random() - 0.5) * this.intensity;
      this.y = (Math.random() - 0.5) * this.intensity;
      this.intensity *= 0.85;
      if (this.intensity < 0.5) { this.intensity = 0; this.x = 0; this.y = 0; }
    }
  }

  apply(ctx) {
    if (this.intensity > 0) ctx.translate(this.x, this.y);
  }
}

/* ============================================================
   MAIN GAME CLASS
   ============================================================ */
class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.ui = new UIManager();
    this.sound = new SoundManager();
    this.achievements = new AchievementManager();
    this.daily = new DailyReward();
    this.shake = new ScreenShake();
    this.particles = new ParticlePool(CONFIG.MAX_PARTICLES);
    this.popups = new ScorePopup();

    this.state = 'loading';
    this.difficulty = 'medium';
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.coinsCollected = 0;
    this.lives = CONFIG.LIVES;
    this.spawnTimer = 0;
    this.gameTime = 0;
    this.elapsedTime = 0;
    this.bestTime = 0;
    this.hardScore = 0;
    this.maxCombo = 1;

    this.keys = {};
    this.touchX = null;
    this.player = null;
    this.coins = [];
    this.bombs = [];
    this.animFrame = null;
    this.fps = 60;
    this.fpsFrames = 0;
    this.fpsTime = 0;
    this.paused = false;
    /* stats for achievements */
    this.stats = {
      totalCoins: parseInt(localStorage.getItem('coinrush_totalCoins') || '0'),
      bestScore: parseInt(localStorage.getItem('coinrush_bestScore') || '0'),
      bestTime: parseInt(localStorage.getItem('coinrush_bestTime') || '0'),
      maxCombo: parseInt(localStorage.getItem('coinrush_maxCombo') || '1'),
      hardScore: parseInt(localStorage.getItem('coinrush_hardScore') || '0'),
      dailyCount: this.daily.getTotal(),
    };

    this._resize();
    this._bindEvents();
    this._preload();
  }

  /* ----- RESIZE ----- */
  _resize() {
    const scale = Math.min(window.innerWidth / CONFIG.WIDTH, window.innerHeight / CONFIG.HEIGHT);
    this.canvas.width = CONFIG.WIDTH;
    this.canvas.height = CONFIG.HEIGHT;
    this.canvas.style.width = (CONFIG.WIDTH * scale) + 'px';
    this.canvas.style.height = (CONFIG.HEIGHT * scale) + 'px';
    this.scale = scale;
  }

  /* ----- EVENT BINDING ----- */
  _bindEvents() {
    /* keyboard */
    document.addEventListener('keydown', e => {
      this.keys[e.key] = true;
      if (e.key === ' ' || e.key === 'Escape') {
        if (this.state === 'playing') this.togglePause();
      }
    });
    document.addEventListener('keyup', e => { this.keys[e.key] = false; });

    /* touch / mouse for game */
    this.canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.touches[0];
      this.touchX = t.clientX;
    }, { passive: false });
    this.canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      const t = e.touches[0];
      this.touchX = t.clientX;
    }, { passive: false });
    this.canvas.addEventListener('touchend', e => {
      this.touchX = null;
    });
    this.canvas.addEventListener('mousemove', e => {
      if (this.state === 'playing') this.touchX = e.clientX;
    });
    this.canvas.addEventListener('mouseleave', () => { this.touchX = null; });

    /* UI buttons */
    document.getElementById('play-btn').addEventListener('click', () => this._startGame());
    document.getElementById('restart-btn').addEventListener('click', () => this._startGame());
    document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());
    document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
    document.getElementById('quit-btn').addEventListener('click', () => this._goToMenu());
    document.getElementById('menu-btn').addEventListener('click', () => this._goToMenu());
    document.getElementById('sound-btn').addEventListener('click', () => {
      const en = this.sound.toggle();
      this.ui.updateSoundBtn(en);
      this.sound.play('click');
    });
    document.getElementById('instructions-btn').addEventListener('click', () => {
      this.ui.showScreen('instructions-screen');
      this.sound.play('click');
    });
    document.getElementById('instructions-back-btn').addEventListener('click', () => {
      this.ui.showScreen('main-menu');
      this.sound.play('click');
    });
    document.getElementById('fullscreen-btn').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
      this.sound.play('click');
    });

    /* difficulty buttons */
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.difficulty = btn.dataset.diff;
        this.sound.play('click');
      });
    });

    /* resize */
    window.addEventListener('resize', () => this._resize());
  }

  /* ----- ASSET PRELOADING ----- */
  _preload() {
    this.sound.preload((done, total) => {
      const pct = (done / total) * 100;
      this.ui.updateLoader(pct, 'Loading sounds...');
      if (done >= total) {
        setTimeout(() => {
          this.ui.hideLoading();
          this.state = 'menu';
          this.ui.showScreen('main-menu');
          this.ui.updateHighScore(this.stats.bestScore);
          this.ui.updateSoundBtn(this.sound.enabled);
          this._showDailyIfNeeded();
          this._loop();
        }, 300);
      }
    });
  }

  /* ----- DAILY REWARD ----- */
  _showDailyIfNeeded() {
    if (this.daily.canClaim()) {
      setTimeout(() => {
        this.ui.showDaily(this.daily, true);
        const btn = document.getElementById('claim-daily-btn');
        if (btn) {
          btn.addEventListener('click', () => {
            const result = this.daily.claim();
            if (result) {
              this.stats.dailyCount = this.daily.getTotal();
              const c = document.getElementById('daily-content');
              c.innerHTML = '<div style="font-size:2rem;margin-bottom:8px">&#127881;</div>' +
                '<div style="font-size:1.2rem;color:#ffd700;margin-bottom:4px">+' + result.bonus + ' bonus points!</div>' +
                '<div style="color:rgba(255,255,255,0.5);font-size:0.85rem">Day ' + result.day + ' streak</div>' +
                '<button class="menu-btn primary-btn" id="daily-ok-btn" style="margin-top:12px">OK</button>';
              document.getElementById('daily-ok-btn').addEventListener('click', () => {
                this.ui.showScreen('main-menu');
              });
              this.sound.play('coin');
            }
          });
        }
      }, 500);
    }
  }

  /* ----- START GAME ----- */
  _startGame() {
    this.sound.resume();
    this.state = 'playing';
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.coinsCollected = 0;
    this.lives = CONFIG.LIVES;
    this.spawnTimer = 0;
    this.gameTime = 0;
    this.elapsedTime = 0;
    this.maxCombo = 1;
    this.coins = [];
    this.bombs = [];
    this.particles = new ParticlePool(CONFIG.MAX_PARTICLES);
    this.popups = new ScorePopup();
    this.player = new Player(CONFIG.WIDTH / 2, CONFIG.HEIGHT - 70);
    this.ui.showScreen(null);
    this.paused = false;
    this.sound.play('click');
    this.sound.play('bgmusic');
  }

  /* ----- PAUSE / RESUME ----- */
  togglePause() {
    if (this.state !== 'playing') return;
    this.paused = !this.paused;
    this.ui.showScreen(this.paused ? 'pause-screen' : null);
    if (this.paused) this.sound.stopBGM();
    else this.sound.play('bgmusic');
    this.sound.play('click');
  }

  /* ----- MENU ----- */
  _goToMenu() {
    this.state = 'menu';
    this.sound.stopBGM();
    this.ui.showScreen('main-menu');
    this.ui.updateHighScore(this.stats.bestScore);
  }

  /* ----- UPDATE ----- */
  _update() {
    if (this.state !== 'playing' || this.paused) return;

    this.elapsedTime++;
    this.gameTime = this.elapsedTime / 60;

    const diff = DIFFICULTY[this.difficulty];
    const spd = diff.speed * (1 + this.gameTime * 0.008);

    /* Player movement */
    let input = 0;
    if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) input = -1;
    if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) input = 1;
    if (this.touchX !== null) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = CONFIG.WIDTH / rect.width;
      const gameX = (this.touchX - rect.left) * scaleX;
      if (Math.abs(gameX - this.player.x) > 5) {
        input = gameX > this.player.x ? 1 : -1;
      }
    }
    this.player.vx += input * this.player.speed * 0.3;
    this.player.update();

    /* Combo timer */
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) this.combo = 1;
    }

    /* Spawn */
    const interval = Math.max(CONFIG.SPAWN_INTERVAL_MIN,
      CONFIG.SPAWN_INTERVAL_BASE * (1 / diff.spawnRate) / (1 + this.gameTime * 0.005));
    this.spawnTimer++;
    if (this.spawnTimer >= interval) {
      this.spawnTimer = 0;
      this._spawnWave(diff);
    }

    /* Update coins */
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.update(spd);
      if (!c.alive) { this.coins.splice(i, 1); continue; }
      if (this._checkCollision(this.player.getRect(), c.getRect())) {
        this._collectCoin(c, diff);
        this.coins.splice(i, 1);
      }
    }

    /* Update bombs */
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.update(spd);
      if (!b.alive) { this.bombs.splice(i, 1); continue; }
      if (this._checkCollision(this.player.getRect(), b.getRect())) {
        this._hitBomb(b);
        this.bombs.splice(i, 1);
      }
    }

    /* Particles */
    this.particles.update();
    this.popups.update();
    this.shake.update();

    /* HUD */
    this.ui.updateHUD(this.score, this.combo);
  }

  _spawnWave(diff) {
    const sideMargin = 40;
    const x = sideMargin + Math.random() * (CONFIG.WIDTH - sideMargin * 2);

    if (Math.random() < diff.bombChance) {
      this.bombs.push(new Bomb(x, -30));
    } else {
      this.coins.push(new Coin(x, -30));
    }

    /* occasional extra spawn at higher difficulty */
    if (this.gameTime > 15 && Math.random() < 0.3) {
      const x2 = sideMargin + Math.random() * (CONFIG.WIDTH - sideMargin * 2);
      if (Math.random() < diff.bombChance * 0.7) {
        this.bombs.push(new Bomb(x2, -30));
      } else {
        this.coins.push(new Coin(x2, -30));
      }
    }
  }

  _checkCollision(a, b) {
    const pad = 6;
    return a.x < b.x + b.w - pad && a.x + a.w > b.x + pad &&
           a.y < b.y + b.h - pad && a.y + a.h > b.y + pad;
  }

  _collectCoin(coin, diff) {
    const pts = Math.floor(10 * this.combo * diff.scoreMult);
    this.score += pts;
    this.coinsCollected++;
    this.comboTimer = CONFIG.COMBO_TIMEOUT;
    this.combo = Math.min(20, 1 + this.coinsCollected * 0.1);
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.player.glow = 1;

    /* particles */
    this.particles.emit(coin.x, coin.y, 12, {
      color: '#ffd700', spread: 4, upward: 3, life: 30
    });
    this.particles.emit(coin.x, coin.y, 6, {
      color: '#fff', spread: 3, upward: 4, life: 20, size: 2
    });
    this.popups.add(coin.x, coin.y - 10, '+' + pts, '#ffd700');
    this.sound.play('coin');
  }

  _hitBomb(bomb) {
    this.lives--;
    this.shake.trigger(12);
    this.combo = 1;
    this.comboTimer = 0;

    /* explosion particles */
    this.particles.emit(bomb.x, bomb.y, 25, {
      color: '#ff3b3b', spread: 6, upward: 2, life: 35
    });
    this.particles.emit(bomb.x, bomb.y, 15, {
      color: '#ff6600', spread: 5, upward: 3, life: 25, size: 3
    });
    this.particles.emit(bomb.x, bomb.y, 8, {
      color: '#fff', spread: 3, upward: 4, life: 15, size: 2
    });
    this.popups.add(bomb.x, bomb.y - 10, 'BOOM!', '#ff3b3b');
    this.sound.play('bomb');

    if (this.lives <= 0) this._gameOver();
  }

  /* ----- GAME OVER ----- */
  _gameOver() {
    this.state = 'gameover';
    this.sound.stopBGM();
    this.sound.play('gameover');

    /* update stats */
    this.stats.totalCoins += this.coinsCollected;
    if (this.score > this.stats.bestScore) this.stats.bestScore = Math.floor(this.score);
    if (this.gameTime > this.stats.bestTime) this.stats.bestTime = this.gameTime;
    if (this.maxCombo > this.stats.maxCombo) this.stats.maxCombo = this.maxCombo;
    if (this.difficulty === 'hard' && this.score > this.stats.hardScore) {
      this.stats.hardScore = Math.floor(this.score);
    }

    /* save */
    localStorage.setItem('coinrush_totalCoins', this.stats.totalCoins);
    localStorage.setItem('coinrush_bestScore', this.stats.bestScore);
    localStorage.setItem('coinrush_bestTime', this.stats.bestTime.toFixed(1));
    localStorage.setItem('coinrush_maxCombo', this.stats.maxCombo);
    localStorage.setItem('coinrush_hardScore', this.stats.hardScore);

    /* achievements */
    this.achievements.checkAll(this.stats);
    const ach = this.achievements.justUnlocked;
    this.achievements.justUnlocked = null;

    const isNew = this.score >= this.stats.bestScore;
    this.ui.showGameOver(this.score, this.coinsCollected, this.maxCombo, isNew, ach);
    this.ui.updateHighScore(this.stats.bestScore);
  }

  /* ----- DRAW ----- */
  _draw() {
    const ctx = this.ctx;
    ctx.save();

    /* Screen shake */
    this.shake.apply(ctx);

    /* Background gradient */
    const bg = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
    bg.addColorStop(0, '#0a0e27');
    bg.addColorStop(0.4, '#0f172a');
    bg.addColorStop(0.7, '#1a1040');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    /* Stars */
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 137.5 + 50) % CONFIG.WIDTH;
      const sy = (i * 97.3 + 20) % CONFIG.HEIGHT;
      const ss = 0.5 + (i % 3) * 0.5;
      ctx.globalAlpha = 0.2 + Math.sin(Date.now() * 0.001 + i) * 0.15;
      ctx.fillRect(sx, sy, ss, ss);
    }
    ctx.globalAlpha = 1;

    /* Ground glow */
    const gGrad = ctx.createRadialGradient(CONFIG.WIDTH / 2, CONFIG.HEIGHT - 20, 10,
      CONFIG.WIDTH / 2, CONFIG.HEIGHT - 20, CONFIG.WIDTH * 0.6);
    gGrad.addColorStop(0, 'rgba(0,229,255,0.08)');
    gGrad.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, CONFIG.HEIGHT - 40, CONFIG.WIDTH, 40);

    /* Entities */
    for (const c of this.coins) c.draw(ctx);
    for (const b of this.bombs) b.draw(ctx);

    /* Player */
    if (this.player && this.state === 'playing') this.player.draw(ctx);

    /* Particles on top */
    this.particles.draw(ctx);
    this.popups.draw(ctx);

    ctx.restore();
  }

  /* ----- MAIN LOOP ----- */
  _loop(timestamp) {
    const now = timestamp || performance.now();

    /* FPS */
    this.fpsFrames++;
    if (now - this.fpsTime >= 1000) {
      this.fps = this.fpsFrames;
      this.fpsFrames = 0;
      this.fpsTime = now;
      this.ui.updateFPS(this.fps);
    }

    if (this.state === 'playing' && !this.paused) {
      this._update();
    }

    this._draw();

    this.animFrame = requestAnimationFrame(t => this._loop(t));
  }
}

/* ============================================================
   ENTRY POINT
   ============================================================ */
window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  window.game = game; /* for debugging */
});
