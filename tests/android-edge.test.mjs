// Android: a tap that drifts inside the system Back-gesture strip at either side edge is read as Back and leaves the game
// (REPORT 2026-12-10). On Android no button and no tile may start inside that strip, and a stray Back while a game is live
// is caught once: it closes a dialog, or pauses the game and says how to leave.
const GUARD = 32; // CSS px kept clear at each side edge (Android's strip is 24 dp by default, ~32 dp at high sensitivity)
const SIZES = [[412, 915], [915, 412], [863, 256]]; // a phone upright, on its side, and the site's landscape player frame

async function sizeTo(t, w, h) {
  await t.page.setViewportSize({ width: w, height: h });
  await t.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
const bg = (t, o) => t.game('backGuard', o);
const settle = (t, ms = 150) => t.page.waitForTimeout(ms);
// Every visible control: small ones (<= 160 px wide) keep GUARD px from both side edges, wider ones 12 px; none is cut off.
function controls() {
  const out = [], vw = innerWidth, vh = innerHeight;
  for (const el of document.querySelectorAll('button, input, select, [role=button], .card')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') continue;
    if (el.closest('.screen') && !el.closest('.screen.on')) continue;
    if (el.closest('.overlay') && !el.closest('.overlay.on')) continue;
    const scrolls = !!el.closest('#s-layouts, #s-title, .panel .body');
    if (scrolls && (r.bottom < 0 || r.top > vh)) continue; // scrolled out of view, not cut off
    out.push({ id: el.id || (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 16), w: r.width, l: r.left, r: vw - r.right, t: r.top, b: vh - r.bottom, scrolls });
  }
  const over = [];
  for (const sel of ['.hud', '.toolbar', '.topbar', '.levelbar']) { const e = document.querySelector('.screen.on ' + sel); if (e && e.scrollWidth > e.clientWidth + 1) over.push(sel + ' ' + (e.scrollWidth - e.clientWidth) + 'px'); }
  return { out, over };
}
async function checkControls(t, tag) {
  const { out, over } = await t.page.evaluate(controls);
  t.expect(out.length > 0, `${tag}: controls found`);
  for (const c of out) {
    const need = c.w <= 160 ? GUARD : 12;
    t.expect(c.l >= need - .5 && c.r >= need - .5, `${tag}: "${c.id}" (${c.w.toFixed(0)} px) clears the side strips (left ${c.l.toFixed(0)}, right ${c.r.toFixed(0)}, need ${need})`);
    t.expect(c.l >= -.5 && c.r >= -.5 && (c.scrolls || (c.t >= -.5 && c.b >= -.5)), `${tag}: "${c.id}" inside the viewport (top ${c.t.toFixed(0)}, bottom ${c.b.toFixed(0)})`);
  }
  t.expect(!over.length, `${tag}: no bar overflows (${over.join(', ')})`);
}
// The outermost tiles of the board, from their centres and the tile width (the side faces add a few px on the right).
const tileEdges = (t) => t.page.evaluate(() => {
  const s = window.__game.getState(); let l = 1e9, r = -1e9;
  for (const x of s.tiles) if (x.present) { const c = window.__game.act('tileCenter', x.i); l = Math.min(l, c.x - s.tileW / 2); r = Math.max(r, c.x + s.tileW / 2); }
  return { l, r: innerWidth - r, gfx: s.gfx, tileW: s.tileW };
});

function insetTest(gl) {
  return {
    name: `android-01 controls and tiles stay out of the Back-gesture strips (${gl === '1' ? '3D' : 'flat'} tiles)`,
    viewports: ['mobile'],
    url: 'index.html?gl=' + gl,
    async run(t) {
      await bg(t, { android: true });
      t.expect(await t.page.evaluate(() => document.documentElement.classList.contains('android')), 'html.android is set');
      for (const [w, h] of SIZES) {
        const tag = `${w}x${h}`;
        await sizeTo(t, w, h);
        await t.game('scene', 'title'); await settle(t);
        await checkControls(t, tag + ' title');
        await t.game('scene', 'layouts'); await settle(t);
        await checkControls(t, tag + ' layouts');
        if (gl === '1') await t.shot(`android-layouts-${tag}`);
        // the widest boards and a phone board; the first deal also shows the first-game card and its buttons
        for (const layout of ['islands', 'row', 'lake', 'terraces']) {
          await t.game('newGame', { layout, seed: 5 });
          await t.waitForStable(15000);
          const e = await tileEdges(t);
          t.expect(e.l >= GUARD - 2 && e.r >= GUARD - 2, `${tag} ${layout} (${e.gfx}): outer tiles clear the strips (left ${e.l.toFixed(0)}, right ${e.r.toFixed(0)}, tile ${e.tileW})`);
          if (layout === 'islands') { await checkControls(t, `${tag} game`); await t.shot(`android-game-${gl === '1' ? '3d' : 'flat'}-${tag}`); }
        }
        for (const sc of ['pause', 'settings']) { await t.game('scene', sc); await settle(t); await checkControls(t, `${tag} ${sc}`); }
        await t.game('scene', 'game');
      }
      // off Android nothing moves: the board takes its old margins again
      await sizeTo(t, 412, 915);
      await t.game('newGame', { layout: 'islands', seed: 5 });
      await t.waitForStable(15000);
      const on = await tileEdges(t);
      await bg(t, { android: false });
      await settle(t);
      const off = await tileEdges(t);
      t.expect(off.l < on.l - 8 && off.tileW >= on.tileW, `off Android the board uses the full width again (left ${on.l.toFixed(0)} -> ${off.l.toFixed(0)}, tile ${on.tileW} -> ${off.tileW})`);
      t.expect(!(await t.page.evaluate(() => document.documentElement.classList.contains('android'))), 'html.android cleared');
    },
  };
}

// A press on the status strip: a user activation (the guard needs one before it may add a history entry) that changes nothing.
async function press(t) { await t.page.click('#status'); await settle(t); }

export const tests = [
  insetTest('1'),
  insetTest('0'),
  {
    name: 'android-02 one stray Back is caught while a game is live',
    viewports: ['desktop'],
    async run(t) {
      // Put a page before the game so a Back that is not caught has somewhere to go.
      const url = t.page.url();
      await t.page.goto('about:blank');
      await t.page.goto(url, { waitUntil: 'load' });
      await t.page.waitForFunction(() => !!window.__game, null, { timeout: 10000 });
      await t.game('newGame', { layout: 'pyramid', seed: 5 });
      await t.waitForStable(15000);
      await t.game('act', 'solveTo', 136); // a few pairs gone, so there is a game to lose

      t.expect(!(await bg(t)).armed, 'off Android the guard never arms');
      await press(t);
      let g = await bg(t);
      t.expect(!g.armed && !g.onEntry, 'off Android a press adds no history entry');

      await bg(t, { android: true });
      t.expect(!(await bg(t)).armed, 'not armed before a press');
      await press(t);
      g = await bg(t);
      t.expect(g.armed && g.onEntry && g.arms === 1, `a press on a live board arms the guard ${JSON.stringify(g)}`);
      const before = await t.state();

      await t.page.evaluate(() => history.back());
      await settle(t, 350);
      g = await bg(t);
      let s = await t.state();
      t.expect(g.caught === 1 && !g.armed, `the first Back is caught ${JSON.stringify(g)}`);
      t.equal([s.scene, s.overlay, s.paused], ['game', 'o-pause', true], 'still on the board, paused');
      t.equal([s.layoutId, s.seed, s.tilesLeft, s.score, s.historyLen], [before.layoutId, before.seed, before.tilesLeft, before.score, before.historyLen], 'the game is untouched');
      t.expect(/again to leave/.test(await t.page.evaluate(() => document.getElementById('op-back').textContent)), 'the pause card says how to leave');
      t.expect(/again to leave/.test(await t.page.evaluate(() => document.getElementById('toast').textContent)), 'and so does a toast');
      const saved = await t.page.evaluate(() => { try { return JSON.parse(localStorage.getItem('bhm.game.v1')); } catch (e) { return null; } });
      t.expect(!!saved && saved.present.filter(Boolean).length === before.tilesLeft, 'the game was saved');
      await t.shot('android-back-caught');

      // Back closes an open dialog before anything else: Resume re-arms, the pause button opens the card again.
      await t.page.click('#op-resume');
      await settle(t, 800); // longer than the 700 ms after a dialog closes, when a Back is taken as the swipe that closed it
      t.expect((await bg(t)).armed, 'the press on Resume re-armed the guard');
      await t.page.click('#b-pause');
      await settle(t);
      t.equal((await t.state()).overlay, 'o-pause', 'pause card open');
      await t.page.evaluate(() => history.back());
      await settle(t, 350);
      s = await t.state(); g = await bg(t);
      t.equal([s.overlay, s.scene, s.paused, g.caught], [null, 'game', false, 2], 'Back closed the pause card and play goes on');
      t.equal(await t.page.evaluate(() => document.getElementById('op-back').textContent), '', 'no leave notice for a closed dialog');

      // Unarmed, Back leaves as usual.
      t.expect(!(await bg(t)).armed, 'not armed again until the next press');
      await t.page.evaluate(() => { setTimeout(() => history.back(), 0); }); // the page goes away under the call, so let it return first
      await t.page.waitForURL('about:blank', { timeout: 5000 });
      t.equal(t.page.url(), 'about:blank', 'the next Back leaves the page');
    },
  },
  {
    name: 'android-03 a Back right after a dialog closes is the swipe that closed it',
    viewports: ['desktop'],
    async run(t) {
      await t.game('newGame', { layout: 'pyramid', seed: 5 });
      await t.waitForStable(15000);
      await bg(t, { android: true });
      await t.page.click('#b-pause');
      await settle(t);
      t.expect((await bg(t)).armed, 'armed');
      // Android hands the swipe's first touch to the page: here it lands on Resume, then the Back arrives
      await t.page.evaluate(() => { document.getElementById('op-resume').click(); history.back(); });
      await settle(t, 350);
      const s = await t.state(), g = await bg(t);
      t.equal([g.caught, s.overlay, s.paused], [1, null, false], 'caught without pausing again');
    },
  },
  {
    name: 'android-04 the guard steps aside on the title screen and after a win',
    viewports: ['desktop'],
    async run(t) {
      await t.game('newGame', { layout: 'pyramid', seed: 5 });
      await t.waitForStable(15000);
      await bg(t, { android: true });
      await press(t);
      t.expect((await bg(t)).armed, 'armed in a live game');
      const len = await t.page.evaluate(() => history.length);

      await t.game('scene', 'title');
      await settle(t, 350);
      let g = await bg(t);
      t.expect(!g.armed && !g.onEntry && !g.live, `the title screen disarms and steps off the entry ${JSON.stringify(g)}`);
      t.equal(g.caught, 0, 'stepping off is not counted as a caught Back');
      await t.page.mouse.click(5, 5);
      await settle(t);
      t.expect(!(await bg(t)).armed, 'a press on the title screen does not arm');
      await t.page.click('#b-play');
      await settle(t);
      t.expect(!(await bg(t)).armed, 'a press on the layout picker does not arm');
      t.equal(await t.page.evaluate(() => history.length), len, 'no extra history entries');

      await t.game('newGame', { layout: 'pyramid', seed: 5 });
      await t.waitForStable(15000);
      await t.game('act', 'solveTo', 2);
      await press(t);
      t.expect((await bg(t)).armed, 'armed one pair from a win');
      await t.game('act', 'solveStep');
      await settle(t, 350);
      g = await bg(t);
      t.expect((await t.state()).gameStatus === 'won' && !g.armed && !g.onEntry && !g.live, `a win disarms ${JSON.stringify(g)}`);
      await t.page.mouse.click(5, 300);
      await settle(t);
      t.expect(!(await bg(t)).armed, 'a press on a cleared board does not arm');
      await bg(t, { android: false });
    },
  },
];
