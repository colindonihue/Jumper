/*
 * Jumper — procedural pixel art.
 * Every tile and sprite is pre-rendered to a small offscreen canvas at the
 * original 16x16 size, then drawn scaled with smoothing off so the game keeps
 * its 2005 pixel charm. Five worlds share geometry but get their own skins.
 */
(function () {
  'use strict';

  var T = 16; // tile size, same as the original DIMENSIONS_OF_GAME_PIECE

  function tile(draw) {
    var c = document.createElement('canvas');
    c.width = T; c.height = T;
    var g = c.getContext('2d');
    draw(g);
    return c;
  }

  function px(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }

  // ---------------------------------------------------------------- walls
  function brickWall(base, dark, light, mortar) {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, base);
      px(g, 0, 0, 16, 1, light);
      px(g, 0, 0, 1, 16, light);
      px(g, 0, 15, 16, 1, dark);
      px(g, 15, 0, 1, 16, dark);
      px(g, 0, 7, 16, 1, mortar);
      px(g, 7, 0, 1, 7, mortar);
      px(g, 11, 8, 1, 8, mortar);
      px(g, 2, 2, 3, 1, light);
      px(g, 9, 10, 3, 1, light);
    });
  }

  function grassWall() {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, '#7a4a21');           // dirt
      px(g, 0, 0, 16, 5, '#2e9e3f');            // grass cap
      px(g, 0, 0, 16, 2, '#5ed16d');
      px(g, 2, 4, 2, 2, '#2e9e3f');             // ragged grass edge
      px(g, 7, 4, 2, 3, '#2e9e3f');
      px(g, 12, 4, 2, 2, '#2e9e3f');
      px(g, 3, 8, 2, 2, '#5c3417');             // dirt clumps
      px(g, 10, 11, 3, 2, '#5c3417');
      px(g, 6, 13, 2, 1, '#9c6a35');
      px(g, 13, 7, 2, 2, '#9c6a35');
      px(g, 0, 15, 16, 1, '#4a2a11');
    });
  }

  function crystalWall() {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, '#4b4e63');
      px(g, 0, 0, 16, 1, '#6d7190');
      px(g, 0, 0, 1, 16, '#6d7190');
      px(g, 15, 0, 1, 16, '#2c2e3d');
      px(g, 0, 15, 16, 1, '#2c2e3d');
      px(g, 3, 3, 3, 3, '#34364a');
      px(g, 10, 9, 4, 3, '#34364a');
      px(g, 11, 3, 2, 3, '#9fe8ff');             // embedded crystal
      px(g, 12, 2, 1, 1, '#e6fbff');
      px(g, 4, 10, 2, 3, '#c89cff');
      px(g, 4, 10, 1, 1, '#f0e2ff');
    });
  }

  function coralWall() {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, '#c9a86a');            // sandstone
      px(g, 0, 0, 16, 1, '#e8cf96');
      px(g, 0, 0, 1, 16, '#e8cf96');
      px(g, 15, 0, 1, 16, '#8d723f');
      px(g, 0, 15, 16, 1, '#8d723f');
      px(g, 3, 4, 2, 2, '#a8854a');
      px(g, 9, 8, 3, 2, '#a8854a');
      px(g, 5, 12, 2, 2, '#a8854a');
      px(g, 12, 2, 2, 2, '#ff7e8a');             // bit of coral
      px(g, 2, 9, 1, 2, '#3fbf8f');              // algae
      px(g, 13, 12, 1, 2, '#3fbf8f');
    });
  }

  function stationWall() {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, '#7d8aa0');
      px(g, 0, 0, 16, 1, '#aebccf');
      px(g, 0, 0, 1, 16, '#aebccf');
      px(g, 15, 0, 1, 16, '#3f4757');
      px(g, 0, 15, 16, 1, '#3f4757');
      px(g, 1, 1, 1, 1, '#dfe8f2');              // rivets
      px(g, 14, 1, 1, 1, '#dfe8f2');
      px(g, 1, 14, 1, 1, '#3f4757');
      px(g, 14, 14, 1, 1, '#3f4757');
      px(g, 4, 7, 8, 2, '#5b6679');              // panel groove
      px(g, 4, 7, 8, 1, '#4a5364');
      px(g, 6, 3, 4, 1, '#93a2b8');
    });
  }

  function basaltWall() {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, '#3a3036');
      px(g, 0, 0, 16, 1, '#5a4c52');
      px(g, 0, 0, 1, 16, '#5a4c52');
      px(g, 15, 0, 1, 16, '#241c20');
      px(g, 0, 15, 16, 1, '#241c20');
      px(g, 3, 4, 4, 2, '#2a2227');
      px(g, 10, 9, 4, 3, '#2a2227');
      px(g, 7, 6, 1, 6, '#ff7a1f');              // lava cracks
      px(g, 7, 11, 4, 1, '#ff7a1f');
      px(g, 8, 7, 1, 1, '#ffd23f');
      px(g, 2, 12, 3, 1, '#c2451c');
    });
  }

  // ---------------------------------------------------------------- spikes
  function spikes(up, base, point, shade) {
    return tile(function (g) {
      px(g, 0, up ? 12 : 0, 16, 4, base);
      for (var i = 0; i < 4; i++) {
        var cx = i * 4;
        for (var r = 0; r < 12; r++) {
          var w = Math.max(1, Math.round(4 * (up ? r : (11 - r)) / 11));
          var y = up ? (11 - r) : (4 + r);
          px(g, cx + Math.floor((4 - w) / 2), y, w, 1, point);
        }
        px(g, cx + 1, up ? 2 : 13, 1, 1, shade);
      }
    });
  }

  // ------------------------------------------------------------- lightning
  function lightningTile(vertical, frame, hot, cool) {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, 'rgba(20,20,40,0.45)');
      g.strokeStyle = frame ? hot : cool;
      g.lineWidth = 2;
      g.beginPath();
      if (vertical) {
        var x = frame ? 5 : 9;
        g.moveTo(8, 0); g.lineTo(x, 4); g.lineTo(12 - (x - 4), 8); g.lineTo(x, 12); g.lineTo(8, 16);
      } else {
        var y = frame ? 5 : 9;
        g.moveTo(0, 8); g.lineTo(4, y); g.lineTo(8, 12 - (y - 4)); g.lineTo(12, y); g.lineTo(16, 8);
      }
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 1;
      g.stroke();
      px(g, frame ? 2 : 12, frame ? 12 : 2, 1, 1, '#fff');
    });
  }

  // ------------------------------------------------------------------ exit
  function exitTile(rim, glow) {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, '#101018');
      g.strokeStyle = rim;
      g.lineWidth = 2;
      g.strokeRect(1, 1, 14, 14);
      var grad = g.createRadialGradient(8, 8, 1, 8, 8, 7);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, glow);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(1, 1, 14, 14);
      px(g, 7, 4, 2, 8, glow);   // little doorway
      px(g, 6, 6, 4, 6, glow);
    });
  }

  // ---------------------------------------------------------------- turret
  function turretTile(body, dark, light) {
    return tile(function (g) {
      px(g, 1, 0, 14, 9, body);
      px(g, 1, 0, 14, 2, light);
      px(g, 1, 7, 14, 2, dark);
      px(g, 0, 2, 2, 5, dark);    // side pods
      px(g, 14, 2, 2, 5, dark);
      px(g, 6, 9, 4, 5, dark);    // dropper barrel
      px(g, 5, 13, 6, 2, body);
      px(g, 4, 3, 3, 3, '#ff3b3b'); // menacing eye
      px(g, 9, 3, 3, 3, '#ff3b3b');
      px(g, 5, 4, 1, 1, '#ffd0d0');
      px(g, 10, 4, 1, 1, '#ffd0d0');
    });
  }

  // ------------------------------------------------------- dropped block
  function dropBlock(base, dark, light, bolt) {
    return tile(function (g) {
      px(g, 0, 0, 16, 16, base);
      px(g, 0, 0, 16, 2, light);
      px(g, 0, 0, 2, 16, light);
      px(g, 14, 0, 2, 16, dark);
      px(g, 0, 14, 16, 2, dark);
      px(g, 3, 3, 2, 2, bolt);
      px(g, 11, 3, 2, 2, bolt);
      px(g, 3, 11, 2, 2, bolt);
      px(g, 11, 11, 2, 2, bolt);
      px(g, 6, 6, 4, 4, dark);
      px(g, 7, 7, 2, 2, light);
    });
  }

  // ---------------------------------------------------------------- Melkor
  // The hero: a little round yellow fellow with big eyes, faithful to the
  // original 16x16 Melkor.gif but with more personality.
  function melkorSprite(pose) {
    return tile(function (g) {
      var body = '#ffd23f', shade = '#d9a417', hi = '#fff3b0';
      var squash = pose === 'land' ? 2 : 0;
      var stretch = pose === 'jump' ? 1 : 0;
      var top = 1 + squash - stretch;
      var h = 14 - squash + stretch;
      // body
      px(g, 2, top + 1, 12, h - 2, body);
      px(g, 3, top, 10, h, body);
      px(g, 3, top, 10, 2, hi);
      px(g, 3, top + h - 2, 10, 2, shade);
      px(g, 2, top + h - 2, 1, 1, shade);
      px(g, 13, top + h - 2, 1, 1, shade);
      // feet
      if (pose === 'walk1') { px(g, 2, 14, 4, 2, shade); px(g, 10, 13, 4, 2, shade); }
      else if (pose === 'walk2') { px(g, 2, 13, 4, 2, shade); px(g, 10, 14, 4, 2, shade); }
      else { px(g, 3, 14, 4, 2, shade); px(g, 9, 14, 4, 2, shade); }
      // eyes
      var ey = top + 3;
      if (pose === 'dead') {
        g.strokeStyle = '#222'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(4, ey); g.lineTo(7, ey + 3); g.moveTo(7, ey); g.lineTo(4, ey + 3); g.stroke();
        g.beginPath(); g.moveTo(9, ey); g.lineTo(12, ey + 3); g.moveTo(12, ey); g.lineTo(9, ey + 3); g.stroke();
        px(g, 6, ey + 6, 4, 2, '#222'); // little frown
      } else if (pose === 'blink') {
        px(g, 4, ey + 2, 3, 1, '#222');
        px(g, 9, ey + 2, 3, 1, '#222');
        px(g, 6, ey + 5, 4, 1, '#7a5a00');
      } else {
        px(g, 4, ey, 3, 4, '#ffffff');
        px(g, 9, ey, 3, 4, '#ffffff');
        var look = pose === 'jump' ? 0 : 1;
        px(g, 5, ey + look, 2, 2, '#222');
        px(g, 10, ey + look, 2, 2, '#222');
        if (pose === 'jump') px(g, 6, ey + 5, 4, 2, '#7a5a00'); // "oh!" mouth
        else px(g, 6, ey + 5, 4, 1, '#7a5a00');                 // smile
      }
    });
  }

  // ----------------------------------------------------------- backgrounds
  // Each theme paints a full 640x448 backdrop once into an offscreen canvas.
  function bg(draw) {
    var c = document.createElement('canvas');
    c.width = 640; c.height = 448;
    draw(c.getContext('2d'));
    return c;
  }

  function vgrad(g, c0, c1) {
    var gr = g.createLinearGradient(0, 0, 0, 448);
    gr.addColorStop(0, c0);
    gr.addColorStop(1, c1);
    g.fillStyle = gr;
    g.fillRect(0, 0, 640, 448);
  }

  // Deterministic pseudo-random so backdrops look the same every load.
  function rng(seed) {
    var s = seed;
    return function () {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
  }

  var BACKGROUNDS = {
    forest: bg(function (g) {
      vgrad(g, '#8fd4ff', '#cfeeb8');
      var r = rng(7);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (var i = 0; i < 6; i++) {
        var x = r() * 640, y = 30 + r() * 120;
        g.fillRect(x, y, 50, 10); g.fillRect(x + 10, y - 8, 34, 10);
      }
      for (i = 0; i < 9; i++) {                      // distant pines
        var tx = r() * 640, ty = 300 + r() * 80, th = 60 + r() * 70;
        g.fillStyle = 'rgba(34,104,60,0.55)';
        g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + 22, ty); g.lineTo(tx + 11, ty - th); g.fill();
      }
      g.fillStyle = 'rgba(46,158,63,0.35)';
      g.fillRect(0, 400, 640, 48);
    }),

    cavern: bg(function (g) {
      vgrad(g, '#15131f', '#2c2440');
      var r = rng(13);
      for (var i = 0; i < 18; i++) {                 // stalactites
        var x = r() * 640, h = 20 + r() * 60;
        g.fillStyle = 'rgba(70,72,100,0.5)';
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, 0); g.lineTo(x + 9, h); g.fill();
      }
      for (i = 0; i < 26; i++) {                     // glowing crystals
        var cx = r() * 640, cy = 100 + r() * 330;
        g.fillStyle = r() > 0.5 ? 'rgba(159,232,255,0.5)' : 'rgba(200,156,255,0.5)';
        g.fillRect(cx, cy, 3, 6);
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.fillRect(cx + 1, cy + 1, 1, 1);
      }
    }),

    underwater: bg(function (g) {
      vgrad(g, '#0a3d6b', '#0a6b6b');
      var r = rng(21);
      for (var i = 0; i < 40; i++) {                 // bubbles
        g.strokeStyle = 'rgba(200,240,255,' + (0.1 + r() * 0.2) + ')';
        g.beginPath(); g.arc(r() * 640, r() * 448, 2 + r() * 5, 0, 7); g.stroke();
      }
      for (i = 0; i < 8; i++) {                      // light shafts
        g.fillStyle = 'rgba(180,255,240,0.05)';
        var x = r() * 640;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 40, 0); g.lineTo(x + 120, 448); g.lineTo(x + 40, 448); g.fill();
      }
      for (i = 0; i < 10; i++) {                     // seaweed
        g.strokeStyle = 'rgba(40,160,110,0.6)';
        g.lineWidth = 3;
        var sx = r() * 640;
        g.beginPath(); g.moveTo(sx, 448);
        g.quadraticCurveTo(sx + 12, 400 - r() * 60, sx - 4, 360 - r() * 80);
        g.stroke();
      }
    }),

    space: bg(function (g) {
      vgrad(g, '#05050f', '#10102a');
      var r = rng(42);
      for (var i = 0; i < 130; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.7) + ')';
        g.fillRect(r() * 640, r() * 448, r() > 0.9 ? 2 : 1, 1);
      }
      // a ringed planet
      g.fillStyle = '#b06a4a';
      g.beginPath(); g.arc(520, 90, 38, 0, 7); g.fill();
      g.fillStyle = '#8a4a36';
      g.beginPath(); g.arc(532, 80, 12, 0, 7); g.fill();
      g.strokeStyle = 'rgba(220,200,160,0.8)';
      g.lineWidth = 4;
      g.beginPath(); g.ellipse(520, 90, 62, 14, -0.35, 0, 7); g.stroke();
      // distant station strut
      g.fillStyle = 'rgba(125,138,160,0.25)';
      g.fillRect(0, 300, 640, 6);
      g.fillRect(80, 250, 6, 100);
      g.fillRect(300, 270, 6, 80);
    }),

    volcano: bg(function (g) {
      vgrad(g, '#1c0a0a', '#4a1408');
      var r = rng(99);
      g.fillStyle = 'rgba(120,30,20,0.8)';           // mountain silhouettes
      g.beginPath(); g.moveTo(0, 448); g.lineTo(120, 220); g.lineTo(260, 448); g.fill();
      g.beginPath(); g.moveTo(220, 448); g.lineTo(420, 180); g.lineTo(640, 448); g.fill();
      g.fillStyle = '#ff7a1f';                       // lava glow at crater
      g.fillRect(404, 180, 32, 5);
      for (var i = 0; i < 45; i++) {                 // embers
        g.fillStyle = 'rgba(255,' + Math.floor(120 + r() * 100) + ',40,' + (0.3 + r() * 0.5) + ')';
        g.fillRect(r() * 640, r() * 448, 2, 2);
      }
    })
  };

  // ----------------------------------------------------------- theme table
  function theme(name, label, wall, spikeBase, spikePoint, lightHot, lightCool, exitRim, exitGlow, msgColor) {
    return {
      name: name,
      label: label,
      wall: wall,
      spikeUp: spikes(true, spikeBase, spikePoint, '#ffffff'),
      spikeDown: spikes(false, spikeBase, spikePoint, '#ffffff'),
      lightningH: [lightningTile(false, 0, lightHot, lightCool), lightningTile(false, 1, lightHot, lightCool)],
      lightningV: [lightningTile(true, 0, lightHot, lightCool), lightningTile(true, 1, lightHot, lightCool)],
      exit: exitTile(exitRim, exitGlow),
      turret: turretTile('#5a5f6e', '#33363f', '#8a8fa0'),
      drop: dropBlock('#6e7687', '#3f4451', '#9aa3b5', '#2c303a'),
      background: BACKGROUNDS[name],
      msgColor: msgColor
    };
  }

  window.ART = {
    TILE: T,
    themes: {
      forest: theme('forest', 'Whispering Forest', grassWall(),
        '#5c3417', '#a8a8a8', '#ffe94a', '#ffb83f', '#3fae5a', '#a0ffc0', '#1c3a10'),
      cavern: theme('cavern', 'Crystal Caverns', crystalWall(),
        '#34364a', '#cfd4ee', '#9fe8ff', '#c89cff', '#9fe8ff', '#d9f6ff', '#cfe6ff'),
      underwater: theme('underwater', 'Sunken Depths', coralWall(),
        '#8d723f', '#e8e3d0', '#7afcff', '#3fd0ff', '#ffd23f', '#fff3b0', '#d9f6ff'),
      space: theme('space', 'Station Epsilon', stationWall(),
        '#3f4757', '#dfe8f2', '#ff5a5a', '#ff9a3f', '#5ad1ff', '#cfeeff', '#cfe0ff'),
      volcano: theme('volcano', 'Molten Core', basaltWall(),
        '#241c20', '#ffd0a0', '#ffd23f', '#ff7a1f', '#ff7a1f', '#ffd0a0', '#ffd9b0')
    },
    melkor: {
      idle: melkorSprite('idle'),
      blink: melkorSprite('blink'),
      walk1: melkorSprite('walk1'),
      walk2: melkorSprite('walk2'),
      jump: melkorSprite('jump'),
      land: melkorSprite('land'),
      dead: melkorSprite('dead')
    }
  };
})();
