const strip = (src, frameCount, columns = frameCount, rows = 1) => ({ src, frameCount, columns, rows })

// These sheets were drawn facing the left edge of the frame. Keep their native
// direction so enemies approaching from the right look toward the player.
const motion = (stride, bob, tilt, walkOrder, windup, strike, recovery, strikeMs, recoveryMs) => ({
  sourceFacing: 'left',
  stride,
  bob,
  tilt,
  walkOrder,
  attack: {
    windup,
    strike,
    recovery,
    strikeMs,
    recoveryMs,
  },
})
const pose = (track, frames) => ({ track, frames })

export const ENEMY_SPRITE_ORDER = Object.freeze([
  'forja',
  'hacker',
  'construccion',
  'energia',
  'logistica',
  'biologia',
])

// These roster rows are shared with enemy-roster-animated-sheet.png:
// forja, hacker, biologia, logistica, energia, construccion.
export const ENEMY_SPRITE_SETS = Object.freeze({
  forja: {
    row: 0,
    color: 0xff8c3d,
    walk: strip('/assets/villain-forja-walk.webp', 5),
    attack: strip('/assets/villain-forja-attack.webp', 5),
    motion: motion(38, 2.4, 0.018, [0, 1, 2, 3, 4, 3, 2, 1],
      pose('attack', [0, 1, 0, 1, 1]), pose('attack', [2, 3]), pose('attack', [4, 0]), 430, 760),
  },
  hacker: {
    row: 1,
    color: 0x6afa72,
    walk: strip('/assets/villain-hacker-walk.webp', 5),
    attack: strip('/assets/villain-hacker-attack.webp', 5),
    motion: motion(31, 3.2, 0.026, [0, 1, 2, 3, 4, 3, 2, 1],
      pose('attack', [0, 1, 0, 1]), pose('attack', [2, 3]), pose('attack', [4, 0]), 410, 700),
  },
  construccion: {
    row: 5,
    color: 0xe3ae60,
    walk: strip('/assets/villain-construccion-walk.webp', 3),
    attack: strip('/assets/villain-construccion-attack.webp', 3),
    motion: motion(48, 1.8, 0.012, [0, 1, 2, 1],
      pose('walk', [0, 1, 0, 2]), pose('attack', [1]), pose('attack', [2, 0]), 470, 820),
  },
  energia: {
    row: 4,
    color: 0x63dfff,
    walk: strip('/assets/villain-energia-walk.webp', 4),
    attack: { sources: ['/assets/villain-energia-attack-a.webp', '/assets/villain-energia-attack-b.webp'] },
    motion: motion(34, 2.5, 0.022, [0, 1, 2, 3, 2, 1],
      pose('walk', [0, 1, 0, 1]), pose('attack', [0, 1]), pose('walk', [2, 1, 0]), 500, 720),
  },
  logistica: {
    row: 3,
    color: 0xffc24d,
    walk: strip('/assets/villain-logistica-walk.webp', 5),
    attack: strip('/assets/villain-logistica-attack.webp', 5),
    motion: motion(40, 2, 0.016, [0, 1, 2, 3, 4, 3, 2, 1],
      pose('attack', [0, 1, 0, 1, 1]), pose('attack', [2, 3]), pose('attack', [4, 0]), 450, 780),
  },
  biologia: {
    row: 2,
    color: 0x81e84d,
    walk: strip('/assets/villain-biologia-walk.webp', 3),
    // This file is one full attack pose, not a three-frame sheet. Splitting it
    // into columns cuts the robot into unrelated pieces during its attack.
    attack: { sources: ['/assets/villain-biologia-attack.webp'] },
    motion: motion(32, 2.8, 0.021, [0, 1, 2, 1],
      pose('walk', [0, 1, 0, 1]), pose('attack', [0]), pose('walk', [2, 0]), 420, 740),
  },
})
