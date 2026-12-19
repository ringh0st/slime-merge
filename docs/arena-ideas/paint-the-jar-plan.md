# Paint the Jar: plan

A new Slime Arena mode, next to Slime Attack. Mockup: [3-paint.png](3-paint.png).

## The rules (decided)

| Topic | Rule |
|---|---|
| Jar | **One shared jar.** Both players drop into it at the same time, each in their own color (pink = you, green = them). |
| Steal | When two slimes of the same size merge, the new slime takes the color of the **newest** of the two (the one that landed last). Dropping onto their slimes steals them. |
| Overflow | **The jar burps.** Slimes over the line pop out with a splash and play goes on. Nobody loses by overflowing. |
| Score | **By size:** each slime counts by its area (r²). The bar at the top shows the share, e.g. 62% / 38%. |
| Match | **Best of 3 rounds, 60 s each.** The last 10 s is **Paint Fever** 🔥. Most color when time runs out wins the round. |

```
  ┌──────── 62% ████████████░░░░░░ 38% ────────┐
  │   🩷 you drop        Lena drops 🟢          │
  │      ↓                   ↓                  │
  │  - - - - - - line (burp above) - - - - -    │
  │        🟢 + 🩷(newer) → ✨ 🩷 stolen         │
  │   🩷 🟢 🩷 🩷 🟢 🩷                          │
  └──────────── ⏱ 0:23 · Round ● ● ○ ──────────┘
```

**Still to decide while play-testing:** what Fever does (suggestion: every steal also repaints the slimes touching it), how long you wait between drops, and whether Rainbow and Bomb pieces stay in this mode (suggestion: Rainbow = a paint bucket that repaints what it touches; no rocks).

## How it works under the hood

Slime Attack gives each player their own jar. Here both players share one jar, so **only one device runs the physics: the host.**

```
  HOST phone                                  GUEST phone
  ┌───────────────────────┐   drop {x, tier}  ┌──────────────────────┐
  │ runs the real jar     │ ◀──────────────── │ aims and taps        │
  │ (Matter.js)           │                   │                      │
  │ steals, burps, score  │ ────────────────▶ │ draws the jar from   │
  │                       │ jar snapshot      │ snapshots (GhostJar, │
  └───────────────────────┘ 10×/s + owner     │ full size)           │
                                              └──────────────────────┘
```

- **Guest lag:** a drop takes a round trip before it shows up in the shared jar. To hide that, the guest draws their own falling piece right away until the host's snapshot includes it.
- **Fairness:** the host's own drops are held back by the same delay (about 150 ms), so the host doesn't get a head start.
- **Message budget:** Slime Attack sends about 10 messages a second per match over Supabase Realtime. This mode sends the same, plus the guest's drops (about 1 a second). Check the project's Realtime plan limit before release.

## What changes in the code

| Where | Change |
|---|---|
| `src/game/engine.js` | Each slime gets `plugin.owner` (0 or 1) and `plugin.born` (when it was spawned). `processMerges` gives the new slime the newer parent's owner. A `paint` mode: overflow calls a burp (built from `clearTop`, which already pops what's over the line) instead of `gameOver`. A second dropper with its own aim and its own piece queue. `snapshot()` sends each slime's owner. |
| `src/paint.js` (new) | The rules as small pure functions: `stealOwner(a, b)`, `paintShare(bodies)`, round and match results, Fever timing. With `paint.test.js` next to it (`npm test`). |
| `src/usePaint.js` (new) | The match, like `useArena.js`: reuses `findMatch` and `joinMatch`, then adds host/guest roles and the `drop`, `jar`, `round` and `again` messages. |
| `src/components/PaintArena.jsx` (new) | Screen: the color bar, the timer, round dots, the steal sparkle, and the round-end and match-end cards. |
| `Arena.jsx` | A mode switch at the top: **Slime Attack** / **Paint the Jar**. |
| `draw.js` | Draws a slime in its owner's color (pink/green, same size per tier) via the existing `color` option. |
| Rewards | Reuse `WIN_GOO`, `ARENA_POINTS` and the weekly arena board, so there's no new server table. |

## Steps (each one is playable)

1. **Local, one device first.** Two droppers on one phone: left half pink, right half green. This tests whether it's fun with no network, and it doubles as the **Couch Battle** idea for free.
2. **The rules in the engine:** owner, steal, burp, score by size, 60 s rounds, Fever. Unit tests for the steal and score rules.
3. **Screen:** color bar, round dots, steal sparkle and sound, round-end card.
4. **Online:** host runs the jar, guest sends drops, snapshots with owners, guest prediction. Test with `?localfight` in two tabs, then with two phones.
5. **Play-test and tune:** time between drops, round length, what Fever does, specials.
6. **Release:** on staging behind `isArenaOpen` first, then on the real game.

## Risks

- **Guest lag on a bad connection.** Mitigated by prediction, plus a "weak connection" note if snapshots arrive late.
- **Host leaves mid-match.** Same rule as Slime Attack: after `SILENCE_MS` without a message, the other player wins.
- **Spam dropping.** A short wait between drops (start at 0.7 s and tune it).
