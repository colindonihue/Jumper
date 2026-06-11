/*
 * Jumper — level data.
 *
 * Levels use the exact character legend from the original 2005 level editor:
 *   #  wall block          M  Melkor's start
 *   }  exit block          A  block turret (patrols its row)
 *   ~  lightning (horiz)   $  lightning (vertical)
 *   ^  spikes (up)         V  spikes (down)
 *   %  level message line  /  comment line
 *
 * The grids are 40 x 28 tiles (640 x 448 px at the original 16 px tile).
 * A tiny builder assembles each grid so geometry stays exact; the result is
 * plain ASCII the parser reads just like Level1.txt ... did back in the day.
 *
 * Physics cheat sheet used while designing (matches the original constants):
 *   single jump rises ~4 tiles, double jump ~7-10 tiles,
 *   so walls 12+ tiles tall REQUIRE stacking turret blocks.
 */
(function () {
  'use strict';

  var COLS = 40, ROWS = 28;

  function grid() {
    var g = [];
    for (var r = 0; r < ROWS; r++) g.push(new Array(COLS).fill(' '));
    var b = {
      put: function (c, r, ch) { g[r][c] = ch; return b; },
      hrun: function (r, c0, c1, ch) { for (var c = c0; c <= c1; c++) g[r][c] = ch; return b; },
      vrun: function (c, r0, r1, ch) { for (var r = r0; r <= r1; r++) g[r][c] = ch; return b; },
      floor: function () { return b.hrun(ROWS - 1, 0, COLS - 1, '#'); },
      ceiling: function () { return b.hrun(0, 0, COLS - 1, '#'); },
      rows: function () { return g.map(function (row) { return row.join(''); }); }
    };
    return b;
  }

  function lvl(msg, build) {
    var b = grid();
    build(b);
    return { msg: msg, rows: b.rows() };
  }

  var L = [];

  /* ============================== WORLD 1 — WHISPERING FOREST ============ */

  // 1. Movement basics.
  L.push(lvl('Welcome back, Melkor! Arrows move, UP jumps. Reach the glowing door.', function (b) {
    b.floor();
    b.hrun(26, 16, 17, '#');           // small step
    b.vrun(24, 25, 26, '#').vrun(25, 25, 26, '#'); // taller step
    b.put(2, 26, 'M').put(37, 26, '}');
  }));

  // 2. Teach the double jump.
  L.push(lvl('Press UP again in mid-air to double-jump over the walls!', function (b) {
    b.floor();
    b.vrun(14, 22, 26, '#');           // 5 tall: needs a double jump
    b.vrun(26, 20, 26, '#');           // 7 tall: a confident double jump
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  // 3. Spikes, plus a no-jumping tunnel.
  L.push(lvl('Mind the thorns! And never jump under the hanging vines.', function (b) {
    b.floor();
    b.hrun(27, 10, 13, '^');           // spike pit one
    b.hrun(27, 20, 24, '^');           // spike pit two
    b.hrun(24, 21, 23, '#');           // optional stepping platform over pit two
    b.hrun(23, 28, 36, '#');           // low ceiling tunnel...
    b.hrun(24, 28, 31, 'V');           // ...with thorns. Walk, don't jump.
    b.put(1, 26, 'M').put(38, 26, '}');
  }));

  // 4. Lightning fences.
  L.push(lvl('Storm fences! Use the ledge to clear the tall one.', function (b) {
    b.floor();
    b.vrun(12, 23, 26, '$');           // short fence: double jump
    b.hrun(22, 19, 20, '#');           // ledge to clear...
    b.vrun(24, 20, 26, '$');           // ...the 7-tall fence
    b.hrun(26, 30, 33, '~');           // floor lightning: leap it
    b.put(1, 26, 'M').put(38, 26, '}');
  }));

  // 5. Turret introduction: the wall is too tall for any jump.
  L.push(lvl('A Block Turret! Bait its blocks, dodge, then climb your own tower.', function (b) {
    b.ceiling().floor();
    b.put(5, 1, 'A');
    b.vrun(28, 15, 26, '#');           // 12 tall: blocks are mandatory
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  /* ============================== WORLD 2 — CRYSTAL CAVERNS =============== */

  // 6. A zig-zag climb.
  L.push(lvl('Climb to the crystal mouth. Don\'t slip onto the shards.', function (b) {
    b.floor();
    b.hrun(27, 20, 30, '^');           // shard bed catches sloppy falls
    b.hrun(24, 0, 5, '#').put(2, 25, 'V').put(3, 25, 'V');
    b.hrun(21, 10, 14, '#');
    b.hrun(18, 4, 8, '#');
    b.hrun(15, 12, 16, '#');
    b.hrun(12, 5, 9, '#');
    b.hrun(9, 14, 19, '#');
    b.hrun(6, 22, 26, '#');
    b.put(8, 26, 'M').put(24, 5, '}');
  }));

  // 7. Three stacked corridors.
  L.push(lvl('Three floors up. Watch your head in the tunnels.', function (b) {
    b.floor();
    b.hrun(18, 0, 30, '#');            // middle deck
    b.hrun(9, 9, 39, '#');             // top deck
    b.hrun(24, 33, 34, '#').hrun(21, 36, 37, '#');   // stairs up, right side
    b.hrun(15, 1, 2, '#').hrun(12, 4, 5, '#');       // stairs up, left side
    b.vrun(10, 23, 26, '$');           // ground hazards
    b.hrun(26, 18, 21, '~');
    b.vrun(14, 14, 17, '$');           // middle deck fence
    b.hrun(17, 24, 26, '~');
    b.hrun(8, 20, 22, '~');            // top deck lightning
    b.put(2, 26, 'M').put(38, 8, '}');
  }));

  // 8. First turret bridge.
  L.push(lvl('Too wide to jump. Trick the turret into paving your path.', function (b) {
    b.ceiling();
    b.put(3, 1, 'A');
    b.hrun(27, 0, 8, '#');
    b.hrun(27, 9, 30, '^');            // a 22-tile shard field
    b.hrun(27, 31, 39, '#');
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  // 9. Precision hops under hanging spikes.
  L.push(lvl('Sharp above, sharp below. Short hops only.', function (b) {
    b.hrun(27, 0, 39, '^');
    b.hrun(27, 0, 3, '#').hrun(27, 9, 11, '#').hrun(27, 17, 19, '#');
    b.hrun(27, 25, 27, '#').hrun(27, 33, 39, '#');
    b.hrun(21, 13, 14, 'V');           // forces a single jump over gap two
    b.vrun(18, 24, 26, '$');           // fence on the middle island
    b.hrun(20, 21, 23, 'V');           // and low rock over gap three
    b.put(1, 26, 'M').put(38, 26, '}');
  }));

  // 10. Turret, tall wall, lightning finale.
  L.push(lvl('It never stops hunting you. Make that useful.', function (b) {
    b.ceiling().floor();
    b.put(30, 1, 'A');
    b.vrun(14, 15, 26, '#');           // 12 tall: stack to climb
    b.hrun(26, 20, 23, '~');
    b.vrun(28, 21, 26, '$');
    b.put(2, 26, 'M').put(37, 26, '}');
  }));

  /* ============================== WORLD 3 — SUNKEN DEPTHS ================= */

  // 11. Down the trench, up the reef.
  L.push(lvl('Down into the trench, over the urchins, up the reef.', function (b) {
    b.floor();
    b.hrun(27, 24, 28, '^');           // urchin bed
    b.hrun(8, 0, 5, '#');              // starting shelf
    b.hrun(11, 7, 9, '#');
    b.hrun(14, 11, 13, '#').put(11, 15, 'V').put(12, 15, 'V');
    b.hrun(17, 15, 17, '#');
    b.hrun(20, 19, 21, '#');
    b.hrun(24, 30, 31, '#');           // up the reef
    b.hrun(21, 34, 35, '#');
    b.hrun(18, 37, 38, '#');
    b.put(1, 7, 'M').put(38, 17, '}');
  }));

  // 12. The eel garden: ever taller fences.
  L.push(lvl('The eel garden. Each fence is taller than the last.', function (b) {
    b.floor();
    b.vrun(8, 23, 26, '$');                            // 4 tall
    b.hrun(23, 12, 13, '#').vrun(16, 21, 26, '$');     // 6 tall + ledge
    b.hrun(22, 20, 21, '#').vrun(24, 19, 26, '$');     // 8 tall + ledge
    b.hrun(23, 28, 29, '#').hrun(20, 30, 31, '#');     // stair ledges
    b.vrun(32, 17, 26, '$');                           // 10 tall
    b.put(1, 26, 'M').put(38, 26, '}');
  }));

  // 13. Turret bridge with a rock ceiling in the middle.
  L.push(lvl('Urchins below, rock above. Build with care.', function (b) {
    b.ceiling();
    b.put(6, 1, 'A');
    b.hrun(27, 0, 9, '#');
    b.hrun(27, 10, 32, '^');
    b.hrun(27, 33, 39, '#');
    b.hrun(19, 18, 24, 'V');           // hanging rock limits bait jumps mid-field
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  // 14. Bulkheads with guarded doorways.
  L.push(lvl('Through the bulkheads, Melkor. Mind every doorway.', function (b) {
    b.ceiling().floor();
    b.vrun(13, 0, 24, '#');            // bulkhead one: door at floor level
    b.hrun(26, 10, 11, '~');           // laser right before the door
    b.vrun(26, 0, 17, '#');            // bulkhead two: door at mid height
    b.vrun(26, 22, 27, '#');
    b.hrun(24, 15, 16, '#');           // climb to the walkway
    b.hrun(21, 19, 29, '#');           // walkway running through the door
    b.hrun(20, 23, 24, '~');           // laser on the walkway
    b.vrun(32, 23, 26, '$');           // final fence
    b.put(2, 26, 'M').put(37, 26, '}');
  }));

  // 15. Climb while it rains iron.
  L.push(lvl('Climb fast — it rains iron in the deep dark.', function (b) {
    b.ceiling();
    b.put(20, 1, 'A');
    b.hrun(27, 0, 39, '^');
    b.hrun(27, 0, 11, '#');
    b.hrun(24, 0, 10, '#');
    b.hrun(21, 14, 22, '#').vrun(18, 19, 20, '$');
    b.hrun(18, 4, 12, '#');
    b.hrun(15, 16, 26, '#').hrun(14, 20, 22, '~');
    b.hrun(12, 8, 14, '#');
    b.hrun(9, 18, 30, '#');
    b.hrun(6, 30, 38, '#');
    b.put(2, 26, 'M').put(37, 5, '}');
  }));

  /* ============================== WORLD 4 — STATION EPSILON =============== */

  // 16. Decks of the station.
  L.push(lvl('Station Epsilon. Mind the gaps — the void is patient.', function (b) {
    b.floor();
    b.hrun(27, 16, 21, '^');           // breached floor plating
    b.hrun(19, 0, 32, '#');            // deck two
    b.hrun(11, 7, 39, '#');            // deck three
    b.hrun(24, 34, 35, '#').hrun(22, 37, 38, '#');  // stairs to deck two
    b.hrun(16, 1, 2, '#').hrun(13, 4, 5, '#');      // stairs to deck three
    b.vrun(10, 23, 26, '$');           // ground fence
    b.hrun(26, 28, 29, '~');
    b.hrun(12, 24, 26, 'V');           // deck two: watch your head
    b.vrun(12, 15, 18, '$');
    b.hrun(18, 26, 27, '~');
    b.hrun(10, 18, 20, '~');           // deck three lightning
    b.put(2, 26, 'M').put(38, 10, '}');
  }));

  // 17. Two tall walls, one obliging turret.
  L.push(lvl('Two walls, one turret. The freight elevator is out of order.', function (b) {
    b.ceiling().floor();
    b.put(8, 1, 'A');
    b.vrun(12, 15, 26, '#');           // 12 tall: stack and climb
    b.hrun(27, 18, 23, '^');           // breach between the walls
    b.hrun(12, 16, 18, '#');           // high road...
    b.hrun(10, 22, 24, '#');           // ...over the second wall
    b.vrun(30, 16, 26, '#');           // 11 tall
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  // 18. The security lattice (no turret — pure routing).
  L.push(lvl('Security lattice online. Every grid has a window.', function (b) {
    b.floor();
    b.hrun(23, 4, 5, '#');             // ledge over the first fence
    b.vrun(8, 20, 26, '$');
    b.hrun(26, 12, 15, '~');
    b.vrun(18, 0, 22, '$');            // hanging fence: walk under, never jump
    b.vrun(26, 0, 12, '$');            // split fence with a window at rows 13-17
    b.vrun(26, 18, 26, '$');
    b.hrun(20, 21, 22, '#');           // climb to the window...
    b.hrun(17, 23, 24, '#');           // ...and walk off through it
    b.hrun(20, 28, 29, '#');           // landing shelf
    b.hrun(26, 32, 34, '~');
    b.put(1, 26, 'M').put(38, 26, '}');
  }));

  // 19. Cargo pads over a shredded hull.
  L.push(lvl('Hop the cargo pads. Don\'t look down.', function (b) {
    b.ceiling();
    b.put(34, 1, 'A');
    b.hrun(27, 0, 39, '^');
    b.hrun(27, 0, 4, '#').hrun(27, 35, 39, '#');
    b.hrun(23, 7, 9, '#');
    b.hrun(20, 13, 15, '#');
    b.hrun(23, 19, 21, '#');
    b.hrun(19, 25, 27, '#').hrun(15, 25, 27, 'V');
    b.hrun(22, 30, 32, '#');
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  // 20. The reactor: everything at once.
  L.push(lvl('Reactor breach! Everything you\'ve learned, Melkor.', function (b) {
    b.ceiling().floor();
    b.put(10, 1, 'A');
    b.hrun(27, 9, 26, '^');            // 18 wide: no jump clears it. Build.
    b.vrun(30, 13, 26, '#');           // 14 tall: stack on cols 27-29
    b.vrun(34, 0, 17, '$');            // split fence, window at rows 18-21
    b.vrun(34, 22, 26, '$');
    b.hrun(21, 31, 32, '#');           // walk-off ledge through the window
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  /* ============================== WORLD 5 — MOLTEN CORE =================== */

  // 21. Island hopping over the melt.
  L.push(lvl('The floor is lava. Obviously.', function (b) {
    b.hrun(27, 0, 39, '^');
    b.hrun(27, 0, 3, '#').hrun(27, 8, 10, '#').hrun(27, 15, 17, '#');
    b.hrun(27, 23, 25, '#').hrun(27, 30, 32, '#').hrun(27, 36, 39, '#');
    b.hrun(21, 8, 10, 'V');            // low rock over island two: stay low
    b.hrun(22, 13, 14, '#');           // step stones to clear...
    b.hrun(22, 18, 19, '#');
    b.vrun(20, 20, 26, '$');           // ...the mid-air fence
    b.put(1, 26, 'M').put(38, 26, '}');
  }));

  // 22. Bridge and tower over the fire sea.
  L.push(lvl('Iron rain over a fire sea. Make it a road.', function (b) {
    b.ceiling();
    b.put(15, 1, 'A');
    b.hrun(27, 0, 39, '^');
    b.hrun(27, 0, 6, '#').hrun(27, 33, 39, '#');
    b.vrun(19, 22, 26, '#').vrun(20, 22, 26, '#');  // stone pillar mid-sea
    b.vrun(33, 18, 26, '#');           // 9-tall wall guarding home
    b.put(2, 26, 'M').put(38, 26, '}');
  }));

  // 23. The chimneys: climb while slag falls.
  L.push(lvl('Climb the chimneys. Dodge the falling slag.', function (b) {
    b.ceiling().floor();
    b.put(25, 1, 'A');
    b.hrun(24, 6, 12, '#');
    b.hrun(21, 16, 22, '#').vrun(19, 19, 20, '$');
    b.hrun(18, 8, 14, '#');
    b.hrun(15, 18, 24, '#').hrun(14, 21, 22, '~');
    b.hrun(12, 10, 16, '#').hrun(13, 12, 14, 'V');
    b.hrun(9, 20, 26, '#');
    b.hrun(6, 28, 34, '#');
    b.put(2, 26, 'M').put(33, 5, '}');
  }));

  // 24. The bellows: pure timing (no turret).
  L.push(lvl('Breathe. Time every leap. Run.', function (b) {
    b.hrun(27, 0, 39, '^');
    b.hrun(27, 0, 2, '#').hrun(27, 7, 9, '#').hrun(27, 15, 16, '#');
    b.hrun(27, 23, 24, '#').hrun(27, 31, 32, '#').hrun(27, 36, 39, '#');
    b.vrun(5, 24, 26, '$');            // floating fence over gap one
    b.hrun(20, 10, 14, 'V');           // low rock: single jumps only
    b.hrun(23, 19, 20, '~');           // mid-air lightning: skim over it
    b.vrun(27, 22, 26, '$');           // tall fence: full double jump
    b.put(1, 26, 'M').put(38, 26, '}');
  }));

  // 25. The throne of Melkor.
  L.push(lvl('The Throne of Melkor. One last climb, old friend!', function (b) {
    b.ceiling().floor();
    b.put(5, 1, 'A');
    b.vrun(6, 21, 26, '$');            // gatehouse fence
    b.hrun(27, 14, 23, '^');           // lava moat
    b.hrun(23, 16, 18, '#');           // moat platforms
    b.hrun(20, 21, 23, '#');
    b.vrun(28, 15, 26, '#');           // 12-tall keep wall: stack on 24-27
    b.hrun(26, 31, 33, '~');           // throne room lasers
    b.hrun(12, 31, 33, '#');           // the final ascent
    b.hrun(9, 35, 37, '#');
    b.put(2, 26, 'M').put(36, 8, '}');
  }));

  /* ======================================================================== */

  var WORLDS = [
    { theme: 'forest', name: 'Whispering Forest' },
    { theme: 'cavern', name: 'Crystal Caverns' },
    { theme: 'underwater', name: 'Sunken Depths' },
    { theme: 'space', name: 'Station Epsilon' },
    { theme: 'volcano', name: 'Molten Core' }
  ];

  window.LEVELS = {
    COLS: COLS,
    ROWS: ROWS,
    LEVELS_PER_WORLD: 5,
    worlds: WORLDS,
    count: L.length,
    // Returns the level in the original text-file shape: a '%' message line
    // followed by the ASCII grid rows.
    get: function (n) {                 // n is 1-based, like Level1.txt
      var lv = L[n - 1];
      return ['%' + lv.msg].concat(lv.rows);
    },
    worldOf: function (n) {
      return WORLDS[Math.min(WORLDS.length - 1, Math.floor((n - 1) / 5))];
    },
    worldIndexOf: function (n) {
      return Math.min(WORLDS.length - 1, Math.floor((n - 1) / 5));
    }
  };
})();
