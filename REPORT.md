# Bathhouse Mahjong: report

**Status: done (wave 1), plus the visual campaign v3 (see `VISUAL-REPORT.md`) and the mechanics test campaign (see `TEST-CAMPAIGN.md`, 2026-10-31).**

## Visual campaign v3 (2026-10-29)
- **What changed:**
  - **Board:** real 3D resin tiles (three.js r169, vendored) on a dark verde slab, seen through a square oblique "Classic" camera. Tilted and Top-down cameras are options.
  - **Setting:** a painted Bathhouse Row behind the board, in day and Neon Night versions, checked against 1984 HABS photos and measured drawings; a new title painting; a restyled teal-and-brass HUD, dock and title card.
  - **Feel:** a deal-in, a lift-and-clack match with a steam column, sparks and a score pop, a flip-wave shuffle, a turquoise ripple hint, and a win that clears the table and counts up the score.
  - **Phones:** two new portrait layouts (Tufa Terraces, Display Springs); phones start on Terraces; Zoom fills the height; pinch-to-zoom.
  - **Fallbacks:** the 2D renderer remains for no WebGL, software WebGL, slow frames (a watchdog), Settings → Tiles: Flat and `?gl=0`.
  - **file://:** play works there, using a data-URI art bundle.
- **Tests:** there are now 10 test files, including the new `09-render3d`.
  - The final run passed 63/64 at both viewports, with 0 console errors and 0 external requests.
  - The single failure was a combo-count test assumption. The check was fixed and the play suite re-run 10/10.
  - Files: `screenshots/visual-final/run-full.log`, and before/after sheets in `screenshots/visual-final/before-after/`.
- **Review scores before → final (independent reviewer):**

  | Category | Before | Final |
  |---|---|---|
  | Art | 6 | 8 |
  | Lighting | 4 | 8 |
  | Feel | 3 | 7 |
  | UI | 4 | 7 |
  | Typography | 5 | 7 |
  | Readability | 5 | 8 |
  | Mobile | 2 | 7 |
  | Authenticity | 6 | 9 (above the best benchmark) |

  No Major gap remains. The Medium gaps (the win card, the steam, the empty slab, cream dialogs) are listed in VISUAL-REPORT.md.
- **GPU performance:** 57–60 fps animating at both viewports; mobile with the CPU throttled 4× stays at 25–32 fps.
- New research: `research/bathhouse-row-facades.md`.

The wave-1 report follows unchanged.

---

- The final run (`node shared/test-harness/run.mjs games/mahjong --milestone final`) passes **39/39 tests** at desktop (1280×800) and mobile (390×844 @2×).
- No console errors and no external requests.
- All 76 screenshots in `screenshots/final/` were inspected. They were reviewed in contact sheets of 4–8 images, and individual full-size images were checked where needed.
- Nothing has been committed.

## What was built
A mahjong-solitaire game in one hand-written file, `index.html`: about 2,100 lines, 156 KB, no build step.

- **144-tile custom set, all drawn in code.** Every tile has a corner index (1–9, H/N/W/S, R/G, a hollow frame or 1–4) plus a suit shape, so color is never the only cue.

  | Group | Tiles | Corner shape |
  |---|---|---|
  | Springs 1–9 | steaming pools, counted like dots | ● |
  | Bathhouses 1–9 | the eight Row bathhouses north to south, plus the 1936 Administration Building | ■ |
  | Lakes & Fish 1–9 | bass over lake water | ◆ |
  | Mountains (the winds) | Hot Springs, North, West and Sugarloaf | ▲ |
  | Dragons | Red Tile, Green Tile (Maurice), White Stone (novaculite) | ⬢ |
  | Flowers | magnolia, dogwood, redbud, sweetgum | ✿ |
  | Seasons | Garvan tulips, summer lake, autumn slopes, winter steam | ✦ |

  The Quapaw-inspired chevron tile back appears in the shuffle flip.
- **Five original 144-tile layouts:** Classic Pyramid (a four-level stepped pyramid), Mountain Tower, Arlington Towers, Bathhouse Row and Ouachita Islands. Each has a sourced caption.
- **Rules engine.**
  - Deals are guaranteed solvable: they are built backwards from the empty geometry, and each deal keeps its solution as a plan.
  - Shuffle uses the same backward construction, so a shuffled board can still be solved.
  - Hints come from the maintained plan, which is repaired after every move. A bounded DFS solver is the fallback.
  - Unlimited undo and redo.
  - Stuck detection with a recovery dialog.
  - Timer, score, combos, and a one-time "Bathhouse Row complete" +100 toast.
- **Modes and saves.**
  - Classic mode with a random seed, and a Daily Puzzle seeded by date with a rotating layout.
  - Continue after reload.
  - Stats in `localStorage`: totals, streaks, per-layout bests and the daily streak. Everything still works with storage disabled.
- **Presentation.**
  - 3D stacked tiles with cached sprites and a free-tile veil that can be toggled.
  - Selection lift, a pulsing dashed hint ring and a shake on blocked tiles.
  - Matched tiles fly up and fade in puffs of steam; winning sets off a steam burst.
  - Synthesized WebAudio sounds.
  - Light theme and a "Neon Night" dark theme, both automatic and manual, plus a reduced-motion mode.
  - Win screen with a "Did you know?" fact from the trivia bank, from 123 confirmed Places & Landmarks and Nature & Lakes items with sensitive topics filtered out.
- **Screens:** title (Bathhouse Row skyline drawn with the tile art), layout picker with previews, How to Play, Tile Guide (all 42 faces), Stats, Settings, Pause (hides the board), Stuck and Win.
- **Input.**
  - Mouse, touch, and Zoom (1.8×) with drag-to-pan.
  - Full keyboard play: arrow-key cursor, Enter, and H/S/U/R/F/Z/P/N/Esc.
  - A live region announces game events.

## Acceptance criteria (PRD §13)
| AC | Status | Evidence |
|---|---|---|
| AC1 layouts valid (144, no overlap, supported) | met | `02-rules`, `tools/check-layouts.mjs` |
| AC2 deal composition | met | `02-rules` |
| AC3 every deal solvable (100 per layout) | met | `02-rules` (500/500 replay to empty) |
| AC4 blocked tiles can't be selected | met | `03-play`, `03-blocked` |
| AC5 match / non-match behaviour | met | `03-play`, `03-selected`, `03-matched` |
| AC6 flowers and seasons match in group | met | `02-rules` |
| AC7 seed determinism | met | `02-rules` |
| AC8 stuck detection and dialog | met | `03-stuck` |
| AC9 shuffle keeps faces and is solvable | met | `03-play`, `03-shuffled` |
| AC10 undo/redo exact | met | `03-play`, `03-undo` |
| AC11 hints clear the board | met | `03-play` (72 hints in a row clear Bathhouse Row) |
| AC12 win overlay with sourced fact | met | `03-win` |
| AC13 scoring | met | `03-play` (10, combo 25, hint −15, win bonus); Row +100 in `03-row-toast` |
| AC14 daily puzzle | met | `04-modes`, `04-daily` |
| AC15 stats persist | met | `04-modes`, `04-stats` |
| AC16 continue after reload | met | `04-modes`, `04-continue` |
| AC17 no storage | met | `04-modes`, `04-nostorage` |
| AC18 title | met | `01-title` |
| AC19 layout picker | met | `01-layouts` |
| AC20 3D depth | met | `02-layout-*` (visual) |
| AC21 index + shape on every tile; tile guide | met | `01-tile-guide*` |
| AC22 free-tile highlight toggle | met | `05-highlight-on/off` (pixel mean differs) |
| AC23 steam effect and sound | met (sound not listened to) | `03-steam` mid-animation frame; audio code runs without errors in every match |
| AC24 status line shows tile name + fact | met | `03-selected` |
| AC25 help, stats, settings, pause | met | `01-*` |
| AC26 dark theme | met | `05-dark-*` |
| AC27 reduced motion | met | `05-reduced` (settles in < 600 ms) |
| AC28 sound settings; no audio before a gesture | partial | settings tested. The AudioContext is created only on the first user action (by construction), but no test asserts it |
| AC29 keyboard-only play | met | `06-input`, `06-keyboard` |
| AC30 touch play, zoom, pan | met | `06-input`, `06-pointer`, `06-zoom` |
| AC31 44 px targets, no overflow | met | `01-screens` (all visible buttons measured at mobile) |
| AC32 contrast ≥ 4.5:1 | met | `07-quality` and `05-themes`: 52 pairs per theme, lowest 5.64 |
| AC33 live region | met | `06-input` |
| AC34 no console errors / external requests | met | every test |
| AC35 ≥ 55 fps, deal < 50 ms | met | 60.4–61.5 fps animating; deal 0.4 ms |
| AC36 ≤ 2 MB, hooks < 2 s | met | 156 KB; hooks ready in 47–57 ms |

## Test results
- `--milestone final`: **39/39 passed**. There are 7 test files: screens, rules, play, modes, themes, input and quality.
- `tools/check-layouts.mjs 100` (Node, runs the engine extracted from `index.html`) also passes: 7 layouts (the two portrait layouts came with the visual campaign), 100/100 deals each, no layout errors.
- The milestone runs m1–m4 are kept in `screenshots/` for history. `screenshots/index.html` is the gallery regenerated by the final run.
- The defect log in `DEV-PLAN.md` lists 15 defects. 14 are fixed and 1 is mitigated (small tiles on phones).

## Performance
| Metric | Desktop | Mobile |
|---|---|---|
| `window.__game` ready | 47 ms | 55 ms |
| rAF during match animation | 60.7 fps | 60.4 fps |
| JS heap | 9.5 MB | 9.5 MB |
| Deal generation | 0.4 ms | 0.4 ms |
| File size | 156 KB (about 27 KB of it is the inlined fact list) | — |

An idle board draws nothing: rendering only happens when something changes or animates. Tile faces are drawn once per size into cached sprites.

## Known gaps
- **The traditional 4-player mahjong mode (stretch goal) was not built.** The time went into polishing the solitaire core. It would fit best as a separate game or a later wave.
- **Small tiles on portrait phones for wide layouts.**
  - Bathhouse Row is 16 tiles wide, which gives tiles about 22 px wide on a 390 px phone. Arlington Towers gives about 26 px.
  - A one-time toast suggests Zoom or landscape, and Zoom (1.8×, drag to pan) is tested.
  - The Classic Pyramid and Islands layouts fit at about 33 px.
  - The board also leaves vertical space unused in portrait.
- **The independent solver** finds a solution within its 25,000-node budget for about 60–100% of fresh deals, depending on the layout.
  - Hints do not depend on it: the plan built with the deal is repaired after each move and re-checked by simulation, and the solver runs only when a repair fails.
  - If both fail, the hint falls back to "any free pair", which might not keep the board winnable. This was never seen in testing: 72 hints in a row cleared the board.
- **Audio was not listened to** (headless tests). It is synthesized with WebAudio and runs without errors.
- Pinch-to-zoom was added in the visual campaign v3 (see above).
- Arlington Towers' five-level tower stacks look busy at small sizes. The Bathhouse Row silhouette reads less clearly than the Mountain Tower one.
- The redbud and sweetgum tiles have no sourced fact. Their tooltips are plain descriptions, and the research notes call those colors unsourced.
- The Quapaw dome and tile colors are guesses. The help screen says so.
- Out of scope, as the PRD lists: era tile sets, the Lost Landmarks round, the DeSoto helmet tile and the 143° wild tile.

## Harness requests
1. **Mid-animation screenshots.** `t.shot` always waits for `isIdle()`, so a frame in the middle of an effect can't be captured without a game-side hook. I added `act('animAt', ms)`, which freezes the animation clock. A `t.shot(name, { wait: false })` option would make this generic.
2. **Touch drag helper.** Under `hasTouch`, `page.mouse` drags did not reach the game as panning pointer events. A `t.touchDrag(from, to)` helper, or documenting CDP touch dispatch, would help other games. My test dispatches `PointerEvent`s with `pointerType: 'touch'` instead.
3. **Contact sheets for review.** Inspecting 76 screenshots one at a time is slow. A small `gallery.mjs --sheets` mode would speed up visual review: a grid of 4–8 labelled screenshots per PNG. I used a scratch version of this.
4. **Windows note.** A shell whose working directory is inside `screenshots/<milestone>/` locks the folder (`EBUSY` on delete). The runner overwrites files, so this is harmless, but it is worth a line in `LESSONS.md`.

## Files
- `index.html`: the game.
- `MECHANICS.md`, `PRD.md`, `DEV-PLAN.md` (with the test matrix and defect log), `SAMPLES.md`, `research/town-content.md`: the design and planning docs.
- `tests/*.test.mjs`: 7 test files.
- `tools/check-layouts.mjs`: validates layouts and deals in Node.
- `tools/extract-facts.mjs`: rebuilds the inlined fact list from `research/trivia-bank.json`.
- `reference-samples/` is empty. No third-party code was downloaded or copied.

## Update: repainted backgrounds (v2.2.0, 2026-11-02)

The day and night table backdrops and the title painting were repainted. The new source PNGs replace the
`art-src/art.json` sources (git-ignored; the workspace keeps copies of the old and new paintings in
`reference/backgrounds/`) and were packed with the usual tools. Older descriptions of these paintings in
VISUAL-REPORT.md refer to the previous art.

`npm test`: 85/85 passed.

## Fix: Android Back gesture could leave the game (2026-12-10)

- **Cause.** Android's gesture navigation reads a touch that starts in the outer ~24 dp of the left or right edge and
  moves inward as Back (1 CSS px = 1 dp in Android Chrome). Several controls sat inside that strip: the layout picker's
  "Back to title" button and the HUD's Menu and Pause buttons (8 px from the edge at every size), the outer toolbar
  tools on a phone held upright (Hint and Zoom, 8 px), the dialog Close buttons (21 px) and the Settings rows (25 px).
  On a phone held upright the outer tiles of the board sat 9–21 px in (flat tiles). A sloppy tap there, or a drag that
  started there, left the page, and on the tab's first page it closed the tab. iPhone has no side-edge Back gesture.
- **What changed (`index.html`, `board3d.js`):**
  - `IS_ANDROID` (user agent) sets `html.android` at startup. Every layout change below is scoped to it, so iOS and
    desktop pixels and screenshot baselines do not move.
  - `html.android { --edge-guard: 32px }`: the layout picker's top bar, the HUD, the toolbar, the difficulty and seed
    rows, the layout cards and the dialogs (overlay padding) keep their buttons ≥ 32 px from both side edges. The bars
    still reach the edges; only their contents move in.
  - The board keeps every tile ≥ 32 px from both side edges on Android: the flat layout's side margin
    (`layoutBoard`) and the 3D camera fit (`board3d.js` `view.padX`, set by `layoutBoard3D`) use 32 px instead of
    8 / 4 px. Zoomed pan limits use the same margin, so a panned board's outer column can be brought 32 px in.
    Measured at 412×915 (Android): flat tiles 9–13 px → 32–37 px from the left, 15–24 px → 39–46 px from the right;
    3D tiles 17–41 px → 43–64 px from either edge. Landscape boards (915×412, 863×256) were already far from the edges and do not move.
  - **Back guard (Android only, while a game is playing or stuck).** A press (`pointerup`/`click`/`keydown`) pushes one
    `{hsgGuard: 1}` history entry. The first Back lands on it: it ends any pan or pinch, closes an open dialog (the
    pause card resumes, as `Esc` does; the stuck and win cards stay), does nothing more if a dialog closed in the last
    700 ms (the swipe's first touch closed it), and otherwise saves, pauses (the clock stops and the pause card opens)
    and says "Go back again to leave the game." on the pause card and in a toast. It is not pushed again, so the next
    Back leaves. The title screen, the layout picker and a cleared board step off the entry, so it never lingers.
  - Test hook `window.__game.backGuard(opts)` (MECHANICS §10).
  - Canvas context loss: not changed. The 3D board already handles `webglcontextlost` (it falls back to flat tiles),
    as the brief asked, and nothing showed the flat renderer losing its context.
- **Tests:** new `tests/android-edge.test.mjs` (5 tests): controls and tiles clear the strips at 412×915, 915×412 and
  863×256 on the title, layout picker, board, pause and settings, in 3D and flat, and the board widens again off Android;
  one Back caught (game paused, saved and intact, notice shown), Back closes the pause card, the next Back leaves; a
  Back right after a dialog closed is ignored; the guard does not arm on the title or the layout picker and is dropped
  on the title and after a win.
- **Not changed (seen while measuring):** at 863×256, the site's landscape player frame, the HUD, status strip and
  toolbar leave the board about 90 px tall, so its tiles are drawn about 8–14 px wide. Fixed separately: see
  "Fix: short-landscape layout (2026-12-11)" below.

## Fix: short-landscape layout (2026-12-11)

- **Problem.** The site's landscape player (`/play/mahjong/` on a phone held sideways) gives the game a frame of about
  863×256 CSS px (844×300 on other phones). The HUD bar (54 px), the status strip (38 px) and the toolbar (70 px) stood
  above and below the board, leaving it 863×94 (844×138). The 3D board was fitted into that strip with 24 px top and
  bottom margins, so its tiles were drawn **8 px** wide (8–10 px at 844×300); flat tiles hit their 14 px floor and spilled
  past the board's top and bottom. All platforms, before and after the Android fix.
- **Change (`index.html`, `board3d.js`).** Only frames that match `(max-height:340px) and (min-aspect-ratio:2/1)`
  change (CSS `@media` rule, and `shortLand()` in the script with the same query):
  - The game screen becomes a three-column grid: the HUD (Menu, Mute, Pause on one row, the board name, the four
    counters in a row) and the status strip stand in a 212 px column on the left (236 px on Android, whose Menu button and
    status text keep the 32 px edge guard), the six tools in a two-wide column on the right (138 px, 162 px on Android,
    Zoom and the other tools keep 32 px from the right edge). The board area takes the full height.
  - The board fit uses an 8 px top and bottom margin there (flat `layoutBoard`, and a new `view.padY` in `board3d.js`
    for both cameras); the side margin is unchanged. The Android 32 px side margin for tiles is not needed there (the
    columns hold the board 236 px from the left edge and 162 px from the right), so `edgeGuardX()` gives 0 in that frame.
  - Buttons keep their sizes: icon buttons 44×44, tools 58×54.
  - The first-game card uses its compact phone style there (C4-08): 118 px tall at 863×256 instead of about 148; its
    buttons keep their 44 px height.
- **Measured** (tile width × height in CSS px, Pyramid / Islands / Row / Lake / Terraces, seed 5; height = width × 1.3;
  board area in brackets):

  | frame | renderer | before | after (no Android insets) | after (Android) |
  |---|---|---|---|---|
  | 863×256 | 3D Classic | 8 / 8 / 8 / 8 / 8 (863×94) | 22 / 15 / 25 / 22 / 15 (513×256) | 22 / 15 / 25 / 22 / 15 (465×256) |
  | 863×256 | 3D Tilted | 8 / 8 / 8 / 8 / 8 | 23 / 16 / 26 / 24 / 16 | 23 / 16 / 25 / 24 / 16 |
  | 863×256 | flat | 14 / 14 / 14 / 14 / 14, clipped | 25 / 16 / 28 / 25 / 16 | 25 / 16 / 27 / 25 / 16 |
  | 844×300 | 3D Classic | 8 / 8 / 9 / 8 / 8 (844×138) | 26 / 18 / 27 / 27 / 17 (494×300) | 26 / 18 / 24 / 27 / 17 (446×300) |
  | 844×300 | 3D Tilted | 9 / 8 / 10 / 9 / 8 | 27 / 19 / 26 / 28 / 18 | 27 / 19 / 24 / 28 / 18 |
  | 844×300 | flat | 14 (clipped) | 30 / 19 / 29 / 30 / 19 | 30 / 19 / 26 / 30 / 19 |

  The tallest layouts (Islands, Terraces) fill the frame's height and stay at 15–19 px; Zoom (1.35–1.8×) is there for
  them. For comparison, a phone on its side at 915×412 (unchanged) draws 19 / 13 / 21 / 19 / 12 px in 3D Classic. Every other size is unchanged: the HUD, status, toolbar, board-area and every control's box and the tile size on
  the title, layout picker, five boards, pause and settings, in 3D Classic, 3D Tilted and flat, Android on and off, are
  identical to `main` at 412×915, 915×412, 1280×800 and 1440×900.
- **Not changed:** the first deal's tip "tap Zoom, or turn your phone sideways, for bigger tiles" still shows when tiles
  are under 30 px, also in this sideways frame (copy left as is). The pause card at 863×256 shows the clock and its five
  buttons; its "Replay this deal" / "Copy link" row is reached by scrolling the card's body, as before. Settings and the
  other dialogs scroll as before.
- **Tests:** new `tests/short-landscape.test.mjs` (6 tests: 3D Classic, 3D Tilted and flat, each with the Android insets
  on and off) at 863×256 and 844×300: on the title, layout picker, five boards (with and without the first-game card),
  pause and settings, every control is inside the frame, no two overlap, HUD and tool buttons are at least 40 px in
  both dimensions, Android controls keep 32 px and tiles 24 px from the side edges; the board area takes the full
  height, no bar covers it, every tile lies inside it, tiles are at least 15 px wide and fill at least 75% of its height
  or width (the Tilted camera's perspective leaves Pyramid at 79%); with a dialog open only its controls count, and a scrolled body's controls are cut to the part shown; and 915×412 keeps the bars above and below.
