# Jumper — The Adventures of Melkor

A web-playable revival of **Jumper**, the Java puzzle-platformer originally
written from scratch in May 2005. Guide Melkor through 25 increasingly
difficult puzzles across five worlds, using the arrow keys to run, jump and
double-jump — and outsmart the Block Turret that hunts you from above.

The turret's falling blocks will squash you flat... but once they land they
become solid ground. Many puzzles can only be solved by baiting the turret
into building you bridges and staircases.

## Play

Open `index.html` in any modern browser, or serve the folder:

```sh
python3 -m http.server 8000      # then visit http://localhost:8000
```

No build step, no dependencies — it's plain HTML5 canvas + JavaScript.

### Controls

| Key | Action |
| --- | --- |
| ← → | run |
| ↑ | jump (press again in mid-air to **double-jump**) |
| R | restart level (costs a death) |
| P / Esc | pause |
| M | mute |

## The worlds

1. **Whispering Forest** — learn to run, jump, and meet the turret
2. **Crystal Caverns** — climbs, shard fields, and your first turret bridge
3. **Sunken Depths** — eel fences and bulkhead doors
4. **Station Epsilon** — security lattices and the reactor
5. **Molten Core** — everything at once, ending at the Throne of Melkor

## Scoring & high scores

Each level pays a base award (bigger in later worlds) plus a time bonus,
minus a penalty per death. Finish a run — or end it from the pause menu —
to enter your name on the top-10 high score table, which is saved in the
browser (`localStorage`), so scores survive between sessions and you can
battle friends on the same machine.

## Faithfulness to the 2005 original

- Same physics constants: gravity `1.2`, jump impulse `12` (capped `17`),
  run speed `8`, terminal velocity `10`, 32 ms ticks, double jump.
- Same collision rules, transcribed from `Melkor.java`'s side tests.
- Same turret brain: tracks your X at 4 px/tick, fires only when lined up
  with exactly one block in the air, and stops when its muzzle is blocked.
- Same death animation: Melkor pops upward, then plunges off screen.
- Levels still use the original level-editor text format
  (`#` wall, `M` Melkor, `}` exit, `~`/`$` lightning, `^`/`V` spikes,
  `A` turret, `%` level message) — see `js/levels.js`.

Every level has been verified completable by a headless solver that
replicates the game physics exactly.

### Dev shortcut

Append `?level=N` to the URL to jump straight to level N for testing.
