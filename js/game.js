/*
 * Jumper — The Adventures of Melkor (web edition).
 *
 * A faithful rebuild of the 2005 Java original. The physics constants,
 * collision rules, turret brain and death animation are transcribed straight
 * from Game.java / Melkor.java / Level.java; the rendering, worlds, scoring
 * and high-score table are new.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------ constants */
  var T = 16;                       // DIMENSIONS_OF_GAME_PIECE
  var COLS = LEVELS.COLS, ROWS = LEVELS.ROWS;
  var PLAY_W = COLS * T;            // 640
  var PLAY_H = ROWS * T;            // 448
  var HUD_H = 52;                   // bottom strip, like the old drawString row

  var DELAY = 32;                   // ms per tick, the original Timer delay
  var JUMP_DISTANCE = 12;
  var MAX_JUMP = 17;
  var MOVE_SPEED = 8;               // LEFT_DISTANCE / RIGHT_DISTANCE
  var GRAVITY = 1.2;
  var TERMINAL_VELOCITY = 10;
  var PROJECTILE_FALL_SPEED = 4;
  var TURRET_SPEED = 4;
  var TURRET_AIM_SLOP = 8;          // a touch more generous than == in 2005
  var TURRET_COOLDOWN = 10;         // ticks between shots once one has landed

  var DEATH_V0 = 20;                // the famous pop-up-and-fall death
  var DEATH_GRAVITY = 3;

  /* ------------------------------------------------------------- canvas */
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  function fitToWindow() {
    var s = Math.min(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
    s = Math.max(0.5, Math.floor(s * 4) / 4);
    canvas.style.width = (canvas.width * s) + 'px';
    canvas.style.height = (canvas.height * s) + 'px';
  }
  window.addEventListener('resize', fitToWindow);
  fitToWindow();

  /* ------------------------------------------------------------- storage */
  var SCORES_KEY = 'jumper.scores.v1';
  var RUN_KEY = 'jumper.run.v1';

  function loadScores() {
    try { return JSON.parse(localStorage.getItem(SCORES_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveScores(list) {
    try { localStorage.setItem(SCORES_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function submitScore(name, score, levelReached, deaths) {
    var list = loadScores();
    var entry = {
      name: name || 'MELKOR',
      score: score,
      level: levelReached,
      deaths: deaths,
      date: new Date().toISOString().slice(0, 10)
    };
    list.push(entry);
    list.sort(function (a, b) { return b.score - a.score; });
    list = list.slice(0, 10);
    saveScores(list);
    return list.indexOf(entry);
  }
  function loadRun() {
    try { return JSON.parse(localStorage.getItem(RUN_KEY)); } catch (e) { return null; }
  }
  function saveRun(run) {
    try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch (e) {}
  }
  function clearRun() {
    try { localStorage.removeItem(RUN_KEY); } catch (e) {}
  }

  /* ------------------------------------------------------------ level state */
  var G = {
    state: 'title',                 // title | howto | scores | splash | play |
                                    // dying | clear | pause | entry | victory
    levelNumber: 1,
    score: 0,
    totalDeaths: 0,
    levelDeaths: 0,
    levelTicks: 0,
    message: '',
    theme: ART.themes.forest,
    tiles: [],                      // tiles[r][c] -> type string or null
    melkor: null,
    turret: null,
    projectile: null,               // at most one in the air, like 2005
    turretCooldown: 0,
    vx: 0, vy: 0,
    jumpCount: 0,
    facing: 1,
    onGround: false,
    deathVY: 0,
    tick: 0,
    particles: [],
    menuIndex: 0,
    nameBuffer: '',
    clearTally: null,
    splashTimer: 0,
    newScoreRank: -1,
    pauseFrom: 'play'
  };

  var SOLID = { wall: 1, drop: 1, spikeUp: 1, spikeDown: 1 }; // projectile-landable
  var DEADLY = { lightH: 1, lightV: 1 };

  function parseLevel(n) {
    var lines = LEVELS.get(n);
    G.tiles = [];
    for (var r = 0; r < ROWS; r++) G.tiles.push(new Array(COLS).fill(null));
    G.message = '';
    G.melkor = { x: 0, y: 0 };
    G.turret = null;
    G.projectile = null;
    G.turretCooldown = 0;

    var row = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (line.length === 0) continue;
      if (line.charAt(0) === '%') { G.message += line.substring(1); continue; }
      if (line.charAt(0) === '/') continue;
      for (var c = 0; c < Math.min(line.length, COLS); c++) {
        switch (line.charAt(c)) {
          case '#': G.tiles[row][c] = 'wall'; break;
          case '^': G.tiles[row][c] = 'spikeUp'; break;
          case 'V': G.tiles[row][c] = 'spikeDown'; break;
          case '~': G.tiles[row][c] = 'lightH'; break;
          case '$': G.tiles[row][c] = 'lightV'; break;
          case '}': G.tiles[row][c] = 'exit'; break;
          case 'M': G.melkor.x = c * T; G.melkor.y = row * T; break;
          case 'A':
            G.turret = { x: c * T, y: row * T, row: row, minX: 0, maxX: PLAY_W - T };
            break;
        }
      }
      row++;
    }

    // Work out the turret's patrol rail: it stops at anything solid in its row.
    if (G.turret) {
      var tr = G.turret.row, tc = Math.floor(G.turret.x / T);
      var lo = 0, hi = COLS - 1;
      for (var cc = tc - 1; cc >= 0; cc--) if (G.tiles[tr][cc]) { lo = cc + 1; break; }
      for (cc = tc + 1; cc < COLS; cc++) if (G.tiles[tr][cc]) { hi = cc - 1; break; }
      G.turret.minX = lo * T;
      G.turret.maxX = hi * T;
    }

    G.vx = 0; G.vy = 0;
    G.jumpCount = 0;
    G.onGround = false;
    G.levelTicks = 0;
    G.levelDeaths = 0;
    G.theme = ART.themes[LEVELS.worldOf(n).theme];
  }

  /* --------------------------------------------------------------- input */
  var held = {};
  var MENU_KEYS = { ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok', Escape: 'esc' };

  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) >= 0) e.preventDefault();
    SFX.unlock();
    if (e.key === 'm' || e.key === 'M') { SFX.toggleMute(); return; }

    if (G.state === 'play') {
      if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && !e.repeat) {
        if (G.jumpCount < 2) {
          G.vy = G.vy - JUMP_DISTANCE;
          if (G.vy < -MAX_JUMP) G.vy = -MAX_JUMP;
          if (G.jumpCount === 0) SFX.jump(); else SFX.doubleJump();
          G.jumpCount++;
        }
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') openPause();
      if ((e.key === 'r' || e.key === 'R') && !e.repeat) restartLevel(true);
    } else if (G.state === 'entry') {
      handleNameEntry(e);
    } else {
      var k = MENU_KEYS[e.key];
      if (k) handleMenuKey(k);
    }
    held[e.key] = true;
  });
  window.addEventListener('keyup', function (e) { held[e.key] = false; });

  function leftHeld() { return held.ArrowLeft || held.a || held.A; }
  function rightHeld() { return held.ArrowRight || held.d || held.D; }

  /* ------------------------------------------------------------ collisions */
  // Straight transcriptions of Melkor.java's side tests.
  function leftCollision(ox, nx, ny, px, py) {
    return ox <= px - T && nx + T - 1 >= px && ny >= py - T + 1 && ny <= py + T - 1;
  }
  function rightCollision(ox, nx, ny, px, py) {
    return ox >= px + T && nx <= px + T - 1 && ny + T - 1 > py && ny <= py + T - 1;
  }
  function topCollision(oy, nx, ny, px, py) {
    return oy + T - 1 <= py && ny + T - 1 >= py && nx >= px - T + 1 && nx <= px + T - 1;
  }
  function bottomCollision(oy, nx, ny, px, py) {
    return oy >= py + T && ny < py + T && nx >= px - T + 1 && nx <= px + T - 1;
  }

  function collideSide(ox, oy, nx, ny, px, py) {
    if (rightCollision(ox, nx, ny, px, py)) return 'right';
    if (leftCollision(ox, nx, ny, px, py)) return 'left';
    if (topCollision(oy, nx, ny, px, py)) return 'top';
    if (bottomCollision(oy, nx, ny, px, py)) return 'bottom';
    return null;
  }

  function tilesNear(x, y) {
    var out = [];
    var c0 = Math.max(0, Math.floor(x / T) - 2), c1 = Math.min(COLS - 1, Math.floor(x / T) + 2);
    var r0 = Math.max(0, Math.floor(y / T) - 2), r1 = Math.min(ROWS - 1, Math.floor(y / T) + 2);
    for (var r = r0; r <= r1; r++)
      for (var c = c0; c <= c1; c++)
        if (G.tiles[r][c]) out.push({ type: G.tiles[r][c], x: c * T, y: r * T });
    return out;
  }

  /* ------------------------------------------------------------ particles */
  function puff(x, y, n, colors, spread, up) {
    for (var i = 0; i < n; i++) {
      G.particles.push({
        x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * spread,
        vy: -Math.random() * (up || 1.5),
        life: 12 + Math.random() * 14,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }
  var DUST = ['#cfcfcf', '#9a9a9a', '#e8e8e8'];
  var SPARK = ['#fff3b0', '#ffd23f', '#ffffff', '#7afcff'];
  var GOO = ['#ffd23f', '#d9a417', '#fff3b0'];

  function stepParticles() {
    for (var i = G.particles.length - 1; i >= 0; i--) {
      var p = G.particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
      if (p.life <= 0) G.particles.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------ gameplay */
  function startRun(fromLevel, score, deaths) {
    G.levelNumber = fromLevel;
    G.score = score || 0;
    G.totalDeaths = deaths || 0;
    G.particles = [];
    enterLevel(true);
  }

  function enterLevel(withSplash) {
    parseLevel(G.levelNumber);
    if (withSplash && (G.levelNumber - 1) % LEVELS.LEVELS_PER_WORLD === 0) {
      G.state = 'splash';
      G.splashTimer = 70;
      SFX.worldFanfare();
    } else {
      G.state = 'play';
    }
  }

  function restartLevel(penalty) {
    if (penalty) { G.totalDeaths++; }
    parseLevel(G.levelNumber);
    G.state = 'play';
  }

  function heDies() {
    G.totalDeaths++;
    G.levelDeaths++;
    G.state = 'dying';
    G.deathVY = DEATH_V0;
    puff(G.melkor.x + 8, G.melkor.y + 8, 18, GOO, 5, 3);
    SFX.die();
  }

  function heWon() {
    var worldIdx = LEVELS.worldIndexOf(G.levelNumber);
    var base = 1000 + worldIdx * 250;
    var timeBonus = Math.max(0, 1800 - G.levelTicks);
    var penalty = G.levelDeaths * 150;
    var gain = Math.max(250, base + timeBonus - penalty);
    G.score += gain;
    G.clearTally = {
      base: base, timeBonus: timeBonus, penalty: penalty, gain: gain,
      seconds: Math.round(G.levelTicks * DELAY / 1000), timer: 0
    };
    G.state = 'clear';
    SFX.win();
    if (G.levelNumber < LEVELS.count) {
      saveRun({ level: G.levelNumber + 1, score: G.score, deaths: G.totalDeaths });
    }
  }

  function stepPlay() {
    G.levelTicks++;
    var m = G.melkor;
    var oldX = m.x, oldY = m.y;

    // Movement, exactly as the old key listener summed velocities.
    G.vx = (rightHeld() ? MOVE_SPEED : 0) - (leftHeld() ? MOVE_SPEED : 0);
    if (G.vx > 0) G.facing = 1;
    if (G.vx < 0) G.facing = -1;

    m.x += G.vx;
    m.y += Math.trunc(G.vy);

    // Out of bounds, as in Game.java.
    if (m.x <= 0) m.x = 0;
    if (m.x >= PLAY_W - T) m.x = PLAY_W - T;
    if (m.y < 0) m.y = 0;
    var clampedBottom = false;
    if (m.y >= PLAY_H - T) { m.y = PLAY_H - T; G.vy = 0; clampedBottom = true; }

    // Gravity and terminal velocity.
    if (G.vy < TERMINAL_VELOCITY) G.vy += GRAVITY;
    else G.vy = TERMINAL_VELOCITY;

    /* ---------------- the turret's Brain, faithfully dim ---------------- */
    if (G.turret) {
      var t = G.turret;
      if (t.x > m.x) t.x = Math.max(t.x - TURRET_SPEED, Math.max(t.minX, m.x));
      else if (t.x < m.x) t.x = Math.min(t.x + TURRET_SPEED, Math.min(t.maxX, m.x));
      if (t.x < t.minX) t.x = t.minX;
      if (t.x > t.maxX) t.x = t.maxX;
      if (G.turretCooldown > 0) G.turretCooldown--;

      if (!G.projectile && G.turretCooldown === 0 && Math.abs(t.x - m.x) <= TURRET_AIM_SLOP) {
        var col = Math.round(t.x / T);
        // Don't fire if a stack has grown to block the muzzle.
        if (col >= 0 && col < COLS && !G.tiles[t.row + 1][col]) {
          G.projectile = { x: col * T, y: (t.row + 1) * T };
          SFX.turretFire();
        }
      }
    }

    /* ----------------------------- projectile --------------------------- */
    if (G.projectile) {
      var p = G.projectile;
      var pOldY = p.y;
      p.y += PROJECTILE_FALL_SPEED;
      var pc = Math.floor(p.x / T);
      var landed = false;

      // Smush check: the block flattens Melkor if it descends onto him.
      if (G.state === 'play' &&
          m.x > p.x - T && m.x < p.x + T &&
          pOldY + T <= m.y + T && p.y + T - 1 >= m.y && p.y < m.y + T) {
        heDies();
      }

      for (var rr = Math.floor(pOldY / T); rr <= Math.floor((p.y + T) / T) && rr < ROWS; rr++) {
        var tType = (rr >= 0 && rr < ROWS) ? G.tiles[rr][pc] : null;
        if (!tType) continue;
        if (DEADLY[tType]) {                  // lightning vaporizes the block
          puff(p.x + 8, rr * T + 8, 14, SPARK, 4, 2.5);
          SFX.zap();
          G.projectile = null;
          G.turretCooldown = TURRET_COOLDOWN;
          landed = true;
          break;
        }
        if (SOLID[tType] || tType === 'exit') {
          if (p.y + T > rr * T) {
            settleProjectile(pc, rr - 1);
            landed = true;
          }
          break;
        }
      }
      if (!landed && G.projectile && p.y >= PLAY_H - T) {
        settleProjectile(pc, ROWS - 1);
      }
    }

    if (G.state !== 'play') return;   // smushed mid-update

    /* -------------------- Melkor vs the world, 2005-style ---------------- */
    var pieces = tilesNear(m.x, m.y);
    if (G.projectile) pieces.push({ type: 'proj', x: G.projectile.x, y: G.projectile.y });
    if (G.turret) pieces.push({ type: 'turret', x: G.turret.x, y: G.turret.y });

    var grounded = clampedBottom;
    for (var i = 0; i < pieces.length; i++) {
      var pc2 = pieces[i];
      var side = collideSide(oldX, oldY, m.x, m.y, pc2.x, pc2.y);
      if (!side) continue;
      var type = pc2.type;

      if (type === 'exit') { heWon(); return; }
      if (type === 'lightH' || type === 'lightV' || type === 'turret') { heDies(); return; }

      if (type === 'spikeUp' || type === 'spikeDown') {
        if (side === 'top' || side === 'bottom') { heDies(); return; }
        if (side === 'right') m.x = pc2.x + T;
        if (side === 'left') m.x = pc2.x - T;
        continue;
      }

      // wall, landed drop, or the falling projectile: solid behavior
      if (side === 'top') {
        m.y = pc2.y - T;
        if (G.vy > 2) { SFX.land(); puff(m.x + 8, m.y + 15, 4, DUST, 2, 1); }
        G.vy = 0;
        G.jumpCount = 0;
        grounded = true;
      } else if (side === 'right') {
        m.x = pc2.x + T;
      } else if (side === 'left') {
        m.x = pc2.x - T;
      } else if (side === 'bottom') {
        if (type === 'proj') { heDies(); return; }   // headbutting a falling block
        m.y = pc2.y + T;
        G.vy = -G.vy;
      }
    }
    if (clampedBottom) G.jumpCount = 0;
    G.onGround = grounded;
  }

  function settleProjectile(col, row) {
    if (row < 0) row = 0;
    G.tiles[row][col] = 'drop';
    G.projectile = null;
    G.turretCooldown = TURRET_COOLDOWN;
    puff(col * T + 8, row * T + 14, 6, DUST, 2.5, 1);
    SFX.blockLand();
  }

  function stepDying() {
    var m = G.melkor;
    m.y -= G.deathVY;                       // the original pop-up...
    G.deathVY -= DEATH_GRAVITY;             // ...then the plunge
    if (G.deathVY < -8) G.deathVY = -8;     // MAXIMUM_DEATH_PLUNGE-ish clamp
    if (m.y >= PLAY_H + T * 2) {
      parseLevel(G.levelNumber);            // recreate the Level, as in 2005
      G.levelDeaths = Math.max(1, G.levelDeaths); // parseLevel resets it
      G.state = 'play';
    }
  }

  /* ------------------------------------------------------------ menus */
  var TITLE_ITEMS = [];

  function buildTitleItems() {
    TITLE_ITEMS = [{ id: 'new', label: 'New Game' }];
    var run = loadRun();
    if (run && run.level > 1 && run.level <= LEVELS.count) {
      TITLE_ITEMS.push({ id: 'continue', label: 'Continue  (Level ' + run.level + ', ' + run.score + ' pts)' });
    }
    TITLE_ITEMS.push({ id: 'scores', label: 'High Scores' });
    TITLE_ITEMS.push({ id: 'howto', label: 'How to Play' });
  }

  var PAUSE_ITEMS = [
    { id: 'resume', label: 'Resume' },
    { id: 'restart', label: 'Restart Level  (+1 death)' },
    { id: 'savequit', label: 'End Run & Save Score' },
    { id: 'title', label: 'Quit to Title' }
  ];

  function openPause() {
    G.menuIndex = 0;
    G.state = 'pause';
  }

  function handleMenuKey(k) {
    if (G.state === 'title') {
      if (k === 'up') { G.menuIndex = (G.menuIndex + TITLE_ITEMS.length - 1) % TITLE_ITEMS.length; SFX.menuMove(); }
      if (k === 'down') { G.menuIndex = (G.menuIndex + 1) % TITLE_ITEMS.length; SFX.menuMove(); }
      if (k === 'ok') {
        SFX.menuPick();
        var id = TITLE_ITEMS[G.menuIndex].id;
        if (id === 'new') { clearRun(); startRun(1, 0, 0); }
        else if (id === 'continue') { var run = loadRun(); startRun(run.level, run.score, run.deaths); }
        else if (id === 'scores') { G.state = 'scores'; G.newScoreRank = -1; }
        else if (id === 'howto') G.state = 'howto';
      }
    } else if (G.state === 'scores' || G.state === 'howto') {
      if (k === 'ok' || k === 'esc') { G.state = 'title'; G.menuIndex = 0; SFX.menuPick(); }
    } else if (G.state === 'splash') {
      if (k === 'ok') { G.state = 'play'; }
    } else if (G.state === 'clear') {
      if (k === 'ok') advanceAfterClear();
    } else if (G.state === 'victory') {
      if (k === 'ok') { G.state = 'scores'; }
    } else if (G.state === 'pause') {
      if (k === 'up') { G.menuIndex = (G.menuIndex + PAUSE_ITEMS.length - 1) % PAUSE_ITEMS.length; SFX.menuMove(); }
      if (k === 'down') { G.menuIndex = (G.menuIndex + 1) % PAUSE_ITEMS.length; SFX.menuMove(); }
      if (k === 'esc') G.state = 'play';
      if (k === 'ok') {
        SFX.menuPick();
        var pid = PAUSE_ITEMS[G.menuIndex].id;
        if (pid === 'resume') G.state = 'play';
        else if (pid === 'restart') restartLevel(true);
        else if (pid === 'savequit') beginNameEntry();
        else if (pid === 'title') { buildTitleItems(); G.menuIndex = 0; G.state = 'title'; }
      }
    }
  }

  function advanceAfterClear() {
    SFX.menuPick();
    if (G.levelNumber >= LEVELS.count) {
      clearRun();
      SFX.gameComplete();
      beginNameEntry(true);
    } else {
      G.levelNumber++;
      enterLevel(true);
    }
  }

  function beginNameEntry(victory) {
    G.nameBuffer = '';
    G.state = 'entry';
    G.entryVictory = !!victory;
  }

  function handleNameEntry(e) {
    if (e.key === 'Enter') {
      G.newScoreRank = submitScore(G.nameBuffer.trim() || 'MELKOR', G.score,
        Math.min(G.levelNumber, LEVELS.count), G.totalDeaths);
      clearRun();
      G.state = G.entryVictory ? 'victory' : 'scores';
      if (!G.entryVictory) { buildTitleItems(); }
      SFX.menuPick();
    } else if (e.key === 'Backspace') {
      G.nameBuffer = G.nameBuffer.slice(0, -1);
    } else if (e.key.length === 1 && G.nameBuffer.length < 10 && /[\w !\-\.]/.test(e.key)) {
      G.nameBuffer += e.key.toUpperCase();
      SFX.menuMove();
    }
  }

  /* ------------------------------------------------------------ drawing */
  function drawTile(img, c, r) { ctx.drawImage(img, c * T, r * T); }

  function drawWorld() {
    var th = G.theme;
    ctx.drawImage(th.background, 0, 0);
    var lf = Math.floor(G.tick / 4) % 2;
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var t = G.tiles[r][c];
        if (!t) continue;
        if (t === 'wall') drawTile(th.wall, c, r);
        else if (t === 'drop') drawTile(th.drop, c, r);
        else if (t === 'spikeUp') drawTile(th.spikeUp, c, r);
        else if (t === 'spikeDown') drawTile(th.spikeDown, c, r);
        else if (t === 'lightH') drawTile(th.lightningH[lf], c, r);
        else if (t === 'lightV') drawTile(th.lightningV[lf], c, r);
        else if (t === 'exit') {
          drawTile(th.exit, c, r);
          var glow = 0.35 + 0.25 * Math.sin(G.tick / 6);
          ctx.save();
          ctx.globalAlpha = glow;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(c * T + 8, r * T + 8, 12, 0, 7);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    if (G.turret) ctx.drawImage(G.theme.turret, G.turret.x, G.turret.y);
    if (G.projectile) ctx.drawImage(G.theme.drop, G.projectile.x, G.projectile.y);

    drawMelkor();

    for (var i = 0; i < G.particles.length; i++) {
      var p = G.particles[i];
      ctx.globalAlpha = Math.min(1, p.life / 12);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function melkorPose() {
    if (G.state === 'dying') return 'dead';
    if (!G.onGround) return 'jump';
    if (G.vx !== 0) return (Math.floor(G.tick / 4) % 2 === 0) ? 'walk1' : 'walk2';
    if (G.tick % 100 > 94) return 'blink';
    return 'idle';
  }

  function drawMelkor() {
    var img = ART.melkor[melkorPose()];
    ctx.save();
    if (G.facing < 0) {
      ctx.translate(G.melkor.x + T, G.melkor.y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
    } else {
      ctx.drawImage(img, G.melkor.x, G.melkor.y);
    }
    ctx.restore();
  }

  function drawHUD() {
    ctx.fillStyle = '#0c0c14';
    ctx.fillRect(0, PLAY_H, PLAY_W, HUD_H);
    ctx.fillStyle = '#23233a';
    ctx.fillRect(0, PLAY_H, PLAY_W, 2);

    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8e8ff';
    ctx.fillText(G.message, 10, PLAY_H + 18);

    ctx.fillStyle = '#9a9ac0';
    var world = LEVELS.worldOf(G.levelNumber);
    ctx.fillText('World ' + (LEVELS.worldIndexOf(G.levelNumber) + 1) + ': ' + world.name, 10, PLAY_H + 38);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8e8ff';
    ctx.fillText('Score: ' + G.score, PLAY_W - 10, PLAY_H + 18);
    ctx.fillStyle = '#9a9ac0';
    ctx.fillText('Level ' + G.levelNumber + '/' + LEVELS.count +
      '   Deaths: ' + G.totalDeaths + (SFX.isMuted() ? '   [muted]' : ''), PLAY_W - 10, PLAY_H + 38);
    ctx.textAlign = 'left';
  }

  function dim(alpha) {
    ctx.fillStyle = 'rgba(4,4,12,' + alpha + ')';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function bigText(text, y, size, color) {
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(text, PLAY_W / 2 + 3, y + 3);
    ctx.fillStyle = color;
    ctx.fillText(text, PLAY_W / 2, y);
    ctx.textAlign = 'left';
  }

  function drawMenu(items, x, y, lineH) {
    ctx.font = 'bold 16px monospace';
    for (var i = 0; i < items.length; i++) {
      var sel = i === G.menuIndex;
      ctx.textAlign = 'center';
      ctx.fillStyle = sel ? '#ffd23f' : '#c8c8e8';
      ctx.fillText((sel ? '▶ ' : '  ') + items[i].label + (sel ? ' ◀' : '  '), x, y + i * lineH);
    }
    ctx.textAlign = 'left';
  }

  function drawTitle() {
    ctx.drawImage(ART.themes.forest.background, 0, 0);
    dim(0.35);
    bigText('J U M P E R', 120, 56, '#ffd23f');
    bigText('The Adventures of Melkor', 156, 18, '#c8e8ff');
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9a9ac0';
    ctx.fillText('a 2005 classic, rebuilt for the web', PLAY_W / 2, 178);

    // Melkor bounces beside the menu.
    var bounce = Math.abs(Math.sin(G.tick / 12)) * 18;
    ctx.save();
    ctx.translate(PLAY_W / 2 - 150, 250 - bounce);
    ctx.scale(2, 2);
    ctx.drawImage(ART.melkor[(G.tick % 100 > 94) ? 'blink' : 'idle'], 0, 0);
    ctx.restore();

    drawMenu(TITLE_ITEMS, PLAY_W / 2, 250, 30);
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9a9ac0';
    ctx.fillText('Arrows + Enter to choose    M mutes sound', PLAY_W / 2, 420);
    ctx.fillText('original Java version by Colin, May 2005', PLAY_W / 2, 470);
    ctx.textAlign = 'left';
  }

  function drawHowto() {
    ctx.drawImage(ART.themes.cavern.background, 0, 0);
    dim(0.5);
    bigText('HOW TO PLAY', 70, 32, '#ffd23f');
    ctx.font = '14px monospace';
    ctx.fillStyle = '#e8e8ff';
    var lines = [
      ['← →', 'run left and right'],
      ['↑', 'jump — press again in mid-air to DOUBLE-JUMP'],
      ['R', 'restart the level (costs a death)'],
      ['P / Esc', 'pause'],
      ['M', 'mute']
    ];
    var y = 115;
    for (var i = 0; i < lines.length; i++) {
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(lines[i][0], 90, y);
      ctx.fillStyle = '#e8e8ff';
      ctx.fillText(lines[i][1], 190, y);
      y += 26;
    }

    y += 14;
    var th = ART.themes.cavern;
    var legend = [
      [th.wall, 'solid ground'],
      [th.spikeUp, 'spikes: lethal to land on (their sides are safe)'],
      [th.lightningH[0], 'lightning: lethal from EVERY side'],
      [th.turret, 'block turret: tracks you and drops blocks...'],
      [th.drop, '...which squash you — or stack into stairs!'],
      [th.exit, 'the exit. Touch it to win the level']
    ];
    for (i = 0; i < legend.length; i++) {
      ctx.drawImage(legend[i][0], 90, y - 12);
      ctx.fillStyle = '#e8e8ff';
      ctx.fillText(legend[i][1], 120, y);
      y += 26;
    }
    ctx.fillStyle = '#9a9ac0';
    ctx.fillText('Score: clear levels fast with few deaths for big points.', 90, y + 10);
    bigText('Enter to return', 430, 14, '#ffd23f');
  }

  function drawScores() {
    ctx.drawImage(ART.themes.space.background, 0, 0);
    dim(0.5);
    bigText('HIGH SCORES', 64, 32, '#ffd23f');
    var list = loadScores();
    ctx.font = 'bold 14px monospace';
    if (list.length === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c8c8e8';
      ctx.fillText('No heroes yet. Be the first!', PLAY_W / 2, 200);
      ctx.textAlign = 'left';
    }
    var y = 110;
    ctx.fillStyle = '#9a9ac0';
    ctx.fillText('  #  NAME        SCORE   LEVEL  DEATHS  DATE', 80, y);
    y += 24;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      ctx.fillStyle = (i === G.newScoreRank) ? '#ffd23f' : '#e8e8ff';
      var line = ' ' + String(i + 1).padStart(2) + '  ' +
        String(e.name).slice(0, 10).padEnd(10) + '  ' +
        String(e.score).padStart(6) + '   ' +
        String(e.level).padStart(3) + '    ' +
        String(e.deaths).padStart(4) + '   ' + e.date;
      ctx.fillText(line, 80, y);
      y += 24;
    }
    bigText('Enter to return', 430, 14, '#ffd23f');
  }

  function drawSplash() {
    var w = LEVELS.worldOf(G.levelNumber);
    ctx.drawImage(G.theme.background, 0, 0);
    dim(0.45);
    bigText('WORLD ' + (LEVELS.worldIndexOf(G.levelNumber) + 1), 200, 40, '#ffd23f');
    bigText(w.name, 245, 26, '#e8e8ff');
    bigText('Level ' + G.levelNumber, 290, 16, '#9a9ac0');
    drawHUD();
  }

  function drawClear() {
    drawWorld();
    drawHUD();
    dim(0.55);
    var t = G.clearTally;
    bigText('LEVEL CLEAR!', 150, 36, '#ffd23f');
    ctx.font = '15px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8e8ff';
    ctx.fillText('Base ............ ' + t.base, PLAY_W / 2, 210);
    ctx.fillText('Time bonus ...... ' + t.timeBonus + '  (' + t.seconds + 's)', PLAY_W / 2, 234);
    ctx.fillText('Death penalty ... -' + t.penalty, PLAY_W / 2, 258);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('+ ' + t.gain + '  →  ' + G.score, PLAY_W / 2, 292);
    ctx.textAlign = 'left';
    bigText(G.levelNumber >= LEVELS.count ? 'Enter for the final tally!' : 'Enter for the next level', 340, 14, '#c8e8ff');
  }

  function drawEntry() {
    ctx.drawImage(G.theme.background, 0, 0);
    dim(0.55);
    bigText(G.entryVictory ? 'YOU CONQUERED ALL ' + LEVELS.count + ' LEVELS!' : 'RUN COMPLETE', 140, 24, '#ffd23f');
    bigText('Final score: ' + G.score + '   Deaths: ' + G.totalDeaths, 180, 18, '#e8e8ff');
    bigText('Enter your name for the high score table:', 240, 14, '#c8c8e8');
    var blink = (G.tick % 30 < 18) ? '_' : ' ';
    bigText(G.nameBuffer + blink, 285, 28, '#ffffff');
    bigText('type a name, then press Enter', 340, 13, '#9a9ac0');
  }

  function drawVictory() {
    ctx.drawImage(ART.themes.volcano.background, 0, 0);
    dim(0.35);
    if (G.tick % 3 === 0) {
      puff(Math.random() * PLAY_W, 100 + Math.random() * 200, 4, SPARK, 4, 2.5);
    }
    bigText('THE THRONE IS YOURS', 170, 36, '#ffd23f');
    bigText('Melkor rests at last.', 215, 18, '#e8e8ff');
    bigText('Final score: ' + G.score, 260, 22, '#ffffff');
    ctx.save();
    ctx.translate(PLAY_W / 2 - 16, 300);
    ctx.scale(2, 2);
    ctx.drawImage(ART.melkor.idle, 0, 0);
    ctx.restore();
    bigText('Enter to see the high scores', 400, 14, '#c8e8ff');
  }

  function drawPause() {
    drawWorld();
    drawHUD();
    dim(0.55);
    bigText('PAUSED', 160, 36, '#ffd23f');
    drawMenu(PAUSE_ITEMS, PLAY_W / 2, 230, 32);
  }

  /* ------------------------------------------------------------ main loop */
  var last = 0, acc = 0;

  function frame(now) {
    if (!last) last = now;
    acc += Math.min(100, now - last);
    last = now;

    while (acc >= DELAY) {
      acc -= DELAY;
      G.tick++;
      stepParticles();
      if (G.state === 'play') stepPlay();
      else if (G.state === 'dying') stepDying();
      else if (G.state === 'splash') {
        if (--G.splashTimer <= 0) G.state = 'play';
      }
    }

    switch (G.state) {
      case 'title': drawTitle(); break;
      case 'howto': drawHowto(); break;
      case 'scores': drawScores(); break;
      case 'splash': drawSplash(); break;
      case 'clear': drawClear(); break;
      case 'entry': drawEntry(); break;
      case 'victory': drawVictory(); break;
      case 'pause': drawPause(); break;
      default: drawWorld(); drawHUD(); break;
    }
    requestAnimationFrame(frame);
  }

  buildTitleItems();
  parseLevel(1);           // so the title HUD/theme have something to show
  G.state = 'title';

  // Dev/preview shortcut: ?level=N jumps straight into a level.
  var match = /[?&]level=(\d+)/.exec(location.search);
  if (match) {
    var lvlN = Math.max(1, Math.min(LEVELS.count, parseInt(match[1], 10)));
    startRun(lvlN, 0, 0);
  }

  requestAnimationFrame(frame);
})();
