// Short landscape: a phone on its side in the site's player frame (about 863x256, also 844x300). The HUD bar, status strip
// and toolbar above and below the board left it about 90 px tall and the tiles 8-14 px wide (REPORT 2026-12-11). There the
// HUD and status stand in a left column and the tools in a right one, so the board gets the full height.
// Checked in 3D (Classic and Tilted cameras) and flat tiles, with the Android edge insets on and off.
const SIZES = [[863, 256], [844, 300]];
const MIN_TILE = 15; // CSS px: the narrowest tile allowed in these frames (was 8 in 3D; flat tiles hit their 14 px floor and
// spilled off the board). The tallest layouts (Islands, Terraces) are limited by the frame's height, so the board must also
// fill most of the height or the width of its area.
const MIN_FILL = 0.75;
const GUARD = 32; // Android: small controls this far from the side edges (android-edge.test.mjs)
const TILE_GUARD = 24; // Android: tiles this far from the side edges

async function sizeTo(t, w, h) {
  await t.page.setViewportSize({ width: w, height: h });
  await t.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
const settle = (t, ms = 150) => t.page.waitForTimeout(ms);

// Every visible control that can be tapped, with its box; scroll tells whether it sits in a scrolling screen or dialog
// body (its box is then cut to the part shown). With a dialog open only its own controls count: the scrim covers the rest.
function controls() {
  const out = [], top = [...document.querySelectorAll('.overlay.on')].pop();
  for (const el of document.querySelectorAll('button, input, select, [role=button], .card')) {
    let r = el.getBoundingClientRect();
    if (!r.width || !r.height || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') continue;
    if (el.closest('.screen') && !el.closest('.screen.on')) continue;
    if (el.closest('.overlay') && !el.closest('.overlay.on')) continue;
    if (top && !top.contains(el)) continue;
    const scroller = el.closest('#s-layouts, #s-title, .panel .body');
    if (scroller) {
      const v = scroller.getBoundingClientRect(), l = Math.max(r.left, v.left), t = Math.max(r.top, v.top), rr = Math.min(r.right, v.right), b = Math.min(r.bottom, v.bottom);
      if (rr - l < 1 || b - t < 1) continue; // scrolled out of view, not cut off
      r = { left: l, top: t, right: rr, bottom: b, width: rr - l, height: b - t };
    }
    out.push({ id: el.id || (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 16), l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, scroll: !!scroller, hud: !!el.closest('.hud, .toolbar') });
  }
  return { out, vw: innerWidth, vh: innerHeight };
}
async function checkControls(t, tag, android) {
  const { out, vw, vh } = await t.page.evaluate(controls);
  t.expect(out.length > 0, `${tag}: controls found`);
  for (const c of out) {
    t.expect(c.l >= -0.5 && c.r <= vw + 0.5 && (c.scroll || (c.t >= -0.5 && c.b <= vh + 0.5)), `${tag}: "${c.id}" inside the viewport (${c.l.toFixed(0)},${c.t.toFixed(0)} ${c.w.toFixed(0)}x${c.h.toFixed(0)})`);
    if (android && c.w <= 160) t.expect(c.l >= GUARD - 0.5 && vw - c.r >= GUARD - 0.5, `${tag}: "${c.id}" clears the Back strips (left ${c.l.toFixed(0)}, right ${(vw - c.r).toFixed(0)})`);
    if (c.hud) t.expect(Math.min(c.w, c.h) >= 40, `${tag}: "${c.id}" is a usable tap target (${c.w.toFixed(0)}x${c.h.toFixed(0)})`);
  }
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], b = out[j];
    const ix = Math.min(a.r, b.r) - Math.max(a.l, b.l), iy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    const inside = (p, q) => p.l >= q.l && p.r <= q.r && p.t >= q.t && p.b <= q.b; // a button inside a card
    t.expect(!(ix > 1 && iy > 1) || inside(a, b) || inside(b, a), `${tag}: "${a.id}" and "${b.id}" do not overlap`);
  }
}
// The board area, the panels around it, and the box of every tile still on the board (top face).
const boardInfo = (t) => t.page.evaluate(() => {
  const R = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const s = window.__game.getState(); const H = Math.round(s.tileW * 1.3);
  let l = 1e9, r = -1e9, top = 1e9, bot = -1e9;
  for (const x of s.tiles) if (x.present) { const c = window.__game.act('tileCenter', x.i); l = Math.min(l, c.x - s.tileW / 2); r = Math.max(r, c.x + s.tileW / 2); top = Math.min(top, c.y - H / 2); bot = Math.max(bot, c.y + H / 2); }
  return { wrap: R('#board-wrap'), hud: R('.screen.on .hud'), status: R('#status'), toolbar: R('.toolbar'), tiles: { l, r, t: top, b: bot }, tileW: s.tileW, tileH: H, gfx: s.gfx, camera: s.settings.camera, vw: innerWidth };
});
const overlaps = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;

function shortTest(gl, cam, android) {
  const what = `${gl === '1' ? '3D ' + cam : 'flat'}, ${android ? 'Android' : 'no Android insets'}`;
  return {
    name: `short-landscape: the board gets the height, controls fit (${what})`,
    viewports: ['mobile'],
    url: 'index.html?gl=' + gl,
    async run(t) {
      await t.game('backGuard', { android });
      if (cam !== 'classic') { await t.game('unlockAll'); await t.page.evaluate((v) => document.querySelector(`[data-set="camera"] [data-v="${v}"]`).click(), cam); }
      for (const [w, h] of SIZES) {
        const tag = `${w}x${h}`;
        await sizeTo(t, w, h);
        for (const sc of ['title', 'layouts']) { await t.game('scene', sc); await settle(t); await checkControls(t, `${tag} ${sc}`, android); }
        let first = true;
        for (const layout of ['pyramid', 'islands', 'row', 'lake', 'terraces']) {
          await t.game('newGame', { layout, seed: 5 });
          await t.waitForStable(15000);
          const b = await boardInfo(t);
          if (gl === '1') t.equal(b.gfx, '3d', `${tag} ${layout}: 3D tiles`);
          t.expect(b.tileW >= MIN_TILE, `${tag} ${layout} (${b.gfx} ${b.camera}): tiles ${b.tileW}x${b.tileH} px, at least ${MIN_TILE} wide`);
          const fill = Math.max((b.tiles.b - b.tiles.t) / b.wrap.h, (b.tiles.r - b.tiles.l) / b.wrap.w);
          t.expect(fill >= MIN_FILL, `${tag} ${layout}: the tiles fill ${(fill * 100).toFixed(0)}% of the board area's height or width`);
          t.expect(b.wrap.h >= h - 1, `${tag} ${layout}: the board area takes the full height (${b.wrap.w.toFixed(0)}x${b.wrap.h.toFixed(0)})`);
          for (const p of ['hud', 'status', 'toolbar']) t.expect(!overlaps(b[p], b.wrap), `${tag} ${layout}: the ${p} does not cover the board`);
          t.expect(b.tiles.l >= b.wrap.l - 1 && b.tiles.r <= b.wrap.r + 1 && b.tiles.t >= b.wrap.t - 1 && b.tiles.b <= b.wrap.b + 1,
            `${tag} ${layout}: every tile inside the board area (tiles ${b.tiles.l.toFixed(0)}-${b.tiles.r.toFixed(0)} x ${b.tiles.t.toFixed(0)}-${b.tiles.b.toFixed(0)}, board ${b.wrap.l.toFixed(0)}-${b.wrap.r.toFixed(0)} x ${b.wrap.t.toFixed(0)}-${b.wrap.b.toFixed(0)})`);
          if (android) t.expect(b.tiles.l >= TILE_GUARD && b.vw - b.tiles.r >= TILE_GUARD, `${tag} ${layout}: tiles clear the Back strips`);
          if (first) {
            await checkControls(t, `${tag} game`, android); // the first deal also shows the first-game card and its buttons
            await t.shot(`short-${gl === '1' ? '3d-' + cam : 'flat'}-${android ? 'android' : 'plain'}-${tag}`);
            first = false;
          }
        }
        await t.page.evaluate(() => { const c = document.getElementById('coach'); if (c && !c.hidden) document.getElementById('coach-ok').click(); });
        await settle(t);
        await checkControls(t, `${tag} game (no card)`, android);
        for (const sc of ['pause', 'settings']) { await t.game('scene', sc); await settle(t); await checkControls(t, `${tag} ${sc}`, android); }
        await t.game('scene', 'game');
      }
      // A frame just taller than the short ones keeps the bars above and below.
      await sizeTo(t, 915, 412);
      await t.game('newGame', { layout: 'islands', seed: 5 });
      await t.waitForStable(15000);
      const n = await boardInfo(t);
      t.expect(n.hud.w === 915 && n.toolbar.w === 915 && n.wrap.t >= n.hud.b - 0.5 && n.toolbar.t >= n.wrap.b - 0.5, '915x412 keeps the HUD above the board and the tools below');
      await t.game('backGuard', { android: false });
    },
  };
}

export const tests = [
  shortTest('1', 'classic', false),
  shortTest('1', 'classic', true),
  shortTest('1', 'tilted', false),
  shortTest('1', 'tilted', true),
  shortTest('0', 'classic', false),
  shortTest('0', 'classic', true),
];
