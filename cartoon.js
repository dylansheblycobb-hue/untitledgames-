/* Shared smooth cartoon renderer — vector art with cel shading */

window.Cartoon = (() => {
  'use strict';

  const SPRITE = 1;

  function snap(v) { return v; }

  function setup(ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  }

  function px(ctx, x, y, w, h, color) {
    if (w <= 0 || h <= 0 || !color) return;
    const r = Math.min(w, h) * 0.28;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }

  function fill(ctx, x, y, w, h, color, opts = {}) {
    px(ctx, x, y, w, h, color);
    if (opts.stroke) {
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = opts.lineWidth || 2;
      ctx.stroke();
    }
  }

  function shiftColor(color, amount) {
    if (!color || color[0] !== '#') return color;
    const h = color.slice(1);
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
    return `rgb(${clamp(r)},${clamp(g)},${clamp(b)})`;
  }

  function blitRows(ctx, ox, oy, rows, palette, scale = SPRITE) {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const ch = row[dx];
        if (ch === ' ' || ch === '.') continue;
        const c = palette[ch];
        if (c) px(ctx, ox + dx * scale, oy + dy * scale, scale, scale, c);
      }
    });
  }

  function blitList(ctx, ox, oy, pixels, scale = SPRITE) {
    pixels.forEach(([dx, dy, c]) => px(ctx, ox + dx * scale, oy + dy * scale, scale, scale, c));
  }

  function shadow(ctx, x, y, w, h, alpha = 0.28) {
    const g = ctx.createRadialGradient(x + w / 2, y + h, 0, x + w / 2, y + h, w * 0.42);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 1, w * 0.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function eye(ctx, x, y, size, pupil = '#1a1a2e') {
    const s = Math.max(1.2, size);
    ctx.beginPath();
    ctx.arc(x, y, s + 0.6, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = pupil;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + s * 0.12, y + s * 0.1, s * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = pupil;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - s * 0.2, y - s * 0.25, s * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }

  function limb(ctx, x, y, w, h, color) {
    px(ctx, x, y, w, h, color);
    ctx.fillStyle = shiftColor(color, 0.1);
    ctx.fillRect(x, y, w, Math.max(1, h * 0.15));
  }

  function ellipse(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, rad, fill, stroke, sw = 2) {
    const r = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
  }

  const HERO_PAL = (skin, body, hair, trim) => ({
    B: body, b: shiftColor(body, -0.15), T: trim, S: skin, s: shiftColor(skin, -0.12),
    H: hair, h: shiftColor(hair, 0.1), O: '#111', W: '#fff', K: '#222',
    L: body, l: shiftColor(body, -0.22),
  });

  function resolveHeroLook(player, races) {
    const rc = player.race ? races[player.race] : null;
    const app = player.appearance || {};
    return {
      skin: app.skin || rc?.color || '#deb887',
      body: app.body || rc?.body || '#5a8ec0',
      hair: app.hair || rc?.hair || '#3a4860',
      trim: app.trim || rc?.trim || '#9ec5ff',
      eyes: app.eyes || '#1a1a2e',
      hairStyle: app.hairStyle || 'short',
    };
  }

  function blitRowsXY(ctx, ox, oy, rows, palette, scaleX, scaleY) {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const ch = row[dx];
        if (ch === ' ' || ch === '.') continue;
        const c = palette[ch];
        if (c) px(ctx, ox + dx * scaleX, oy + dy * scaleY, scaleX, scaleY, c);
      }
    });
  }

  function blitListXY(ctx, ox, oy, pixels, scaleX, scaleY) {
    pixels.forEach(([dx, dy, c]) => px(ctx, ox + dx * scaleX, oy + dy * scaleY, scaleX, scaleY, c));
  }

  const R = window.CharacterRig;

  function drawHero(ctx, player, races, animFrame) {
    const look = resolveHeroLook(player, races);
    const profile = R.PROFILES.hero(look);
    const bob = R.bodyBob(player);
    const ox = snap(player.x);
    const oy = snap(player.y + bob);
    const pw = player.w;
    const ph = player.h;
    const f = player.facing;

    if (player.invuln > 0 && animFrame % 4 < 2) ctx.globalAlpha = 0.55;

    ctx.save();
    if (f < 0) {
      ctx.translate(ox + pw, oy);
      ctx.scale(-1, 1);
      R.render(ctx, 0, 0, pw, ph, player, profile);
      drawHeroRaceExtras(ctx, 0, 0, pw, ph, player, look);
    } else {
      R.render(ctx, ox, oy, pw, ph, player, profile);
      drawHeroRaceExtras(ctx, ox, oy, pw, ph, player, look);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawHeroRaceExtras(ctx, ox, oy, pw, ph, player, look) {
    const headY = player.crouching ? oy + ph * 0.2 : oy + ph * 0.08;
    if (player.race === 'bunny') {
      ellipse(ctx, ox + pw * 0.28, headY - 10, 4, 11, look.hair || '#3a4860');
      ellipse(ctx, ox + pw * 0.68, headY - 10, 4, 11, look.hair || '#3a4860');
      ellipse(ctx, ox + pw * 0.3, headY - 2, 3, 3, '#ffb8c8');
      ellipse(ctx, ox + pw * 0.7, headY - 2, 3, 3, '#ffb8c8');
    }
    if (player.race === 'angel') {
      ellipse(ctx, ox + pw * 0.78, headY + 4, 2.5, 9, '#ffe680');
      ellipse(ctx, ox + pw * 0.82, headY + 12, 3.5, 7, '#fffacd');
    }
    if (player.race === 'ghoul') {
      ellipse(ctx, ox + pw * 0.16, oy + ph * 0.42, 4, 4, '#8844cc');
      ellipse(ctx, ox + pw * 0.82, oy + ph * 0.48, 4, 4, '#8844cc');
    }
    if (player.race === 'cyborg') {
      ellipse(ctx, ox + pw * 0.12, headY + 4, 4, 4, '#00e5ff');
      ellipse(ctx, ox + pw * 0.84, oy + ph * 0.56, 4, 4, '#00e5ff');
    }
    if (player.armor?.body) {
      roundRect(ctx, ox + pw * 0.18, oy + ph * 0.34, pw * 0.64, ph * 0.22, 6, 'rgba(110,140,180,0.38)', null);
    }
    if (player.armor?.head) {
      roundRect(ctx, ox + pw * 0.2, headY - 8, pw * 0.6, 14, 5, 'rgba(120,136,152,0.48)', null);
    }
  }

  function drawFamilyMember(ctx, m) {
    if (m.anim === 'sit') {
      const x = m.x;
      const y = m.y;
      shadow(ctx, x, y, m.w, m.h, 0.2);
      roundRect(ctx, x + 3, y + m.h - 14, m.w - 6, 12, 5, m.body, shiftColor(m.body, -0.25), 1.6);
      roundRect(ctx, x + 4, y + 10, m.w - 8, m.h - 22, 6, m.trim, shiftColor(m.trim, -0.2), 1.6);
      const headY = y + 8;
      const cx = x + m.w / 2;
      ellipse(ctx, cx, headY + 8, 6, 7, m.skin);
      ellipse(ctx, cx, headY + 2, 7, 4, m.hair);
      eye(ctx, cx - 2.5, headY + 9, 1.6);
      eye(ctx, cx + 2.5, headY + 9, 1.6);
      ctx.beginPath();
      ctx.arc(cx, headY + 13, 3, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = shiftColor(m.skin, -0.15);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (m.beard) roundRect(ctx, cx - 5, headY + 13, 10, 4, 2, m.beard, null);
      return;
    }

    const profile = R.PROFILES.family(m);
    const state = {
      anim: m.anim === 'walk' ? 'run' : 'idle',
      animTimer: m.animTimer || 0,
      attackTimer: 0,
      vy: m.vy || 0,
      blocking: false,
    };
    if (!m.onGround) state.anim = 'jump';
    const bob = R.bodyBob(state);
    const f = m.facing || 1;

    ctx.save();
    if (f < 0) {
      ctx.translate(m.x + m.w, m.y + bob);
      ctx.scale(-1, 1);
      R.render(ctx, 0, 0, m.w, m.h, state, profile);
    } else {
      R.render(ctx, m.x, m.y + bob, m.w, m.h, state, profile);
    }
    ctx.restore();

    const oy = m.y + bob;
    if (m.beard) roundRect(ctx, m.x + m.w / 2 - 5, oy + 18, 10, 4, 2, m.beard, null);
    if (m.small) ellipse(ctx, m.x + m.w / 2, oy + 8, 3, 2, '#ff8899');
    if (m.heldFlower) {
      const fc = m.heldFlower.petal || m.heldFlower;
      ellipse(ctx, m.x + (m.facing > 0 ? m.w - 1 : 1), oy + 20, 4, 4, fc);
      roundRect(ctx, m.x + (m.facing > 0 ? m.w + 1 : -3), oy + 14, 3, 10, 1.5, '#3a7838', null);
    }
  }

  function blitList(ctx, ox, oy, pixels, scale = SPRITE) {
    pixels.forEach(([dx, dy, c]) => px(ctx, ox + dx * scale, oy + dy * scale, scale, scale, c));
  }

  function entityScale(e, tplW, tplH) {
    return Math.max(SPRITE, Math.min(e.w / tplW, e.h / tplH));
  }

  function entityAnchor(e, tplW, tplH, bob = 0) {
    const scale = entityScale(e, tplW, tplH);
    const sw = tplW * scale;
    const sh = tplH * scale;
    return {
      scale,
      x: snap(e.x + (e.w - sw) / 2),
      y: snap(e.y + bob + e.h - sh),
    };
  }

  function drawTrainingPerson(ctx, e, animFrame, opts = {}) {
    const look = e.dummyLook || {
      skin: '#deb887', hair: '#3a2818', eyes: '#2244aa', body: '#6a6a88', trim: '#8888aa', hairStyle: 'short',
    };
    const living = !!(e.boss || e.living);

    if (!living && !e.broken) {
      const poleW = Math.max(5, e.w * 0.12);
      const px0 = e.x + e.w / 2 - poleW / 2;
      roundRect(ctx, px0, e.y + e.h * 0.35, poleW, e.h * 0.65, 3, '#5a4838', '#3a2818', 1.6);
      roundRect(ctx, px0 + 1, e.y + e.h * 0.38, poleW - 2, e.h * 0.62, 2, '#3a2818', null);
    }

    const profile = R.PROFILES.training(look);
    const state = {
      anim: living ? (Math.abs(e.vx || 0) > 0.45 ? 'run' : 'idle') : 'idle',
      animTimer: e.anim || 0,
      attackTimer: 0,
      blocking: false,
      vx: e.vx || 0,
      vy: 0,
      flash: e.flash || 0,
    };
    if (living && e.state && e.state !== 'idle') state.anim = 'run';

    const bob = R.bodyBob(state);
    const facing = e.facing || 1;
    ctx.save();
    if (facing < 0) {
      ctx.translate(e.x + e.w, e.y + bob);
      ctx.scale(-1, 1);
      R.render(ctx, 0, 0, e.w, e.h, state, profile);
    } else {
      R.render(ctx, e.x, e.y + bob, e.w, e.h, state, profile);
    }
    ctx.restore();

    if (e.corrupted || opts.corruption !== false) {
      drawCorruptionVeins(ctx, e.x, e.y + bob, 1, e.w, e.h, living);
    }
    if (opts.corruptionFx) opts.corruptionFx(ctx, e);
  }

  function drawEnemy(ctx, e, animFrame) {
    if (e.type === 'dummy') {
      drawTrainingPerson(ctx, e, animFrame, { corruption: true });
      return;
    }
    if (e.boss) return;

    const look = e.personLook || e.dummyLook || {
      skin: '#deb887', hair: '#3a2818', eyes: '#2244aa', body: '#6a6a88', trim: '#8888aa', hairStyle: 'short',
    };
    let profile = R.profileForPerson(look, e.type);
    if (e.flash > 0) {
      ctx.globalAlpha = 0.88;
      profile = {
        ...profile,
        palette: { ...profile.palette, suit: '#ffffff', suitLight: '#ffffff', skin: '#ffffff', suitDark: '#eeeeee' },
      };
    }
    const state = R.enemyAnimState(e);
    state.blocking = e.blocking;
    const bob = R.bodyBob(state);
    const facing = Math.sign(e.vx || 0) || e.facing || 1;

    ctx.save();
    if (facing < 0) {
      ctx.translate(e.x + e.w, e.y + bob);
      ctx.scale(-1, 1);
      R.render(ctx, 0, 0, e.w, e.h, state, profile);
    } else {
      R.render(ctx, e.x, e.y + bob, e.w, e.h, state, profile);
    }
    ctx.restore();

    if (e.corrupted !== false) {
      drawCorruptionVeins(ctx, e.x, e.y + bob, 1, e.w, e.h, false);
      ellipse(ctx, e.x + e.w * 0.32, e.y + bob + e.h * 0.16, 3, 3, 'rgba(136,68,204,0.55)');
      ellipse(ctx, e.x + e.w * 0.66, e.y + bob + e.h * 0.16, 3, 3, 'rgba(136,68,204,0.55)');
    }
    ctx.globalAlpha = 1;
  }

  function drawCorruptionVeins(ctx, sx, sy, scale, w, h, intense = false) {
    const c = intense ? '#cc00ff' : '#8844cc';
    const c2 = intense ? '#aa00ff' : '#6622aa';
    const ox = sx + w * 0.35;
    const oy = sy + h * 0.22;
    const veins = [
      [[ox + 4, oy + 8], [ox + 6, oy + 18], [ox + 3, oy + 28]],
      [[ox + 18, oy + 6], [ox + 22, oy + 14], [ox + 20, oy + 22]],
      [[ox + 10, oy + 20], [ox + 14, oy + 28], [ox + 8, oy + 36]],
      [[ox + 24, oy + 18], [ox + 28, oy + 26], [ox + 22, oy + 32]],
    ];
    veins.forEach((pts, i) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * scale, pts[0][1] * scale);
      ctx.quadraticCurveTo(pts[1][0] * scale, pts[1][1] * scale, pts[2][0] * scale, pts[2][1] * scale);
      ctx.strokeStyle = i % 2 ? c2 : c;
      ctx.lineWidth = (intense ? 2.4 : 1.8) * scale;
      ctx.lineCap = 'round';
      ctx.stroke();
    });
    if (intense) {
      ellipse(ctx, ox + 6 * scale, oy + 4 * scale, 3 * scale, 3 * scale, '#ff66ff');
      ellipse(ctx, ox + 22 * scale, oy + 24 * scale, 3 * scale, 3 * scale, '#ff66ff');
    }
  }

  function drawTrainingBoss(ctx, e, animFrame, helpers = {}) {
    drawTrainingPerson(ctx, { ...e, living: true, boss: true }, animFrame, {
      corruption: true,
      corruptionFx: helpers.corruptionFx,
    });
  }

  function drawStoneTitan(ctx, e, animFrame, { fill: f, shadow: s, corruptionFx }) {
    s(ctx, e.x, e.y, e.w, e.h);
    const bob = Math.sin(e.anim * 0.08) * 3;
    const tplW = 14;
    const tplH = 14;
    const { x: ex, y: ey, scale } = entityAnchor(e, tplW, tplH, bob);
    blitRows(ctx, ex, ey, [
      '.SSSSSSSSSSSS.',
      'SSSSSSSSSSSSSS',
      'SSSO....OSSSSS',
      'SSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSS',
      '.SS........SS.',
      '.SS........SS.',
      '..SSSSSSSSSS..',
      '...SS....SS...',
      '..SS......SS..',
      '...SS....SS...',
    ], { S: '#6a4038', O: '#ff6633' }, scale);
    f(ctx, e.x + 4 * scale, e.y + e.h - 12 * scale, e.w - 8 * scale, 10 * scale, '#3a2010');
    corruptionFx?.(ctx, e);
  }

  function drawShadowWyrm(ctx, e, animFrame, { fill: f, corruptionFx }) {
    const bob = Math.sin(e.anim * 0.12) * 4;
    const tplW = 18;
    const tplH = 8;
    const { x: ex, y: ey, scale } = entityAnchor(e, tplW, tplH, bob);
    for (let seg = 0; seg < 8; seg++) {
      const sx = ex + e.w * 0.55 - seg * 14 * scale + Math.sin(e.anim * 0.08 + seg) * 3 * scale;
      const sy = ey + 4 * scale + seg * 2 * scale;
      blitRows(ctx, sx, sy, [
        '.DDDDDD.',
        'DDDDDDDD',
        '.DDDDDD.',
      ], { D: seg === 0 ? '#4a3878' : '#2a2040' }, scale);
    }
    blitRows(ctx, ex, ey, [
      '..HHHHHHHH..',
      '.HGGGO OGGH.',
      '.HHHHHHHHH.',
      '..HHHHHHHH..',
    ], { H: '#3a2868', G: '#aa88ff', O: '#111' }, scale);
    corruptionFx?.(ctx, e);
  }

  function drawFrostColossus(ctx, e, animFrame, { fill: f, shadow: s, corruptionFx }) {
    s(ctx, e.x, e.y, e.w, e.h);
    const bob = Math.sin(e.anim * 0.07) * 2;
    const tplW = 12;
    const tplH = 14;
    const { x: ex, y: ey, scale } = entityAnchor(e, tplW, tplH, bob);
    blitRows(ctx, ex, ey, [
      '..IIIIIIII..',
      '.IIIIIIIIII.',
      '.IIO....OII.',
      '.IIIIIIIIII.',
      '.IIIIIIIIII.',
      '.II......II.',
      '..II....II..',
      '...IIIIII...',
      '..II....II..',
      '...II..II...',
    ], { I: '#6a9ab8', O: '#eefaff' }, scale);
    f(ctx, e.x + 6 * scale, e.y + e.h - 10 * scale, e.w - 12 * scale, 8 * scale, '#2a3858');
    corruptionFx?.(ctx, e);
  }

  function drawVoidHermit(ctx, e, animFrame, { fill: f, shadow: s, corruptionFx }) {
    s(ctx, e.x, e.y, e.w, e.h);
    const bob = Math.sin(e.anim * 0.06) * 3;
    const tplW = 12;
    const tplH = 12;
    const { x: ex, y: ey, scale } = entityAnchor(e, tplW, tplH, bob);
    blitRows(ctx, ex, ey, [
      '..VVVVVVVV..',
      '.VHHHHHHHHV.',
      '.VHO O O HHV',
      '.VVVVVVVVVV.',
      '.VVVVVVVVVV.',
      '..VVVVVVVV..',
      '...VVVVVV...',
    ], { V: '#2a1048', H: '#1a0830', O: '#cc88ff' }, scale);
    const ang = e.orbitAngle || 0;
    for (let i = 0; i < 4; i++) {
      const a = ang + (i / 4) * Math.PI * 2;
      px(ctx, ex + e.w / 2 + Math.cos(a) * 32 * scale, ey + 36 * scale + Math.sin(a) * 14 * scale, 5 * scale, 5 * scale, '#bb66ff');
    }
    corruptionFx?.(ctx, e);
  }

  function drawWave100Boss(ctx, e, animFrame, { fill: f, shadow: s, corruptionFx }) {
    const tplW = 12;
    const tplH = 10;
    const { x: ex, y: ey, scale } = entityAnchor(e, tplW, tplH, 0);
    if (e.form === 'map') {
      const pulse = Math.sin(e.anim * 0.12) * 3;
      px(ctx, 0, ey + e.h, 1920, 8, 'rgba(255,0,80,0.08)');
      blitRows(ctx, ex, ey + pulse, [
        '.UUUUUUUU.',
        'UUUUUUUUUU',
        'UUUO..OUUU',
        'UUUUUUUUUU',
        '.UUUUUUUU.',
      ], { U: '#220018', O: animFrame % 8 < 4 ? '#ff0066' : '#8800aa' }, scale);
      corruptionFx?.(ctx, e);
      return;
    }
    if (e.form === 'zombie') {
      s(ctx, e.x, e.y, e.w, e.h);
      const bob = Math.sin(e.anim * 0.1) * 6;
      const z = entityAnchor(e, 10, 10, bob);
      blitRows(ctx, z.x, z.y, [
        '..ZZZZZZ..',
        '.ZGGGGGGZ.',
        '.ZGO O OGZ',
        '.ZGGGGGGZ.',
        '.Z......Z.',
        '..ZZZZZZ..',
        '...ZZZZ...',
      ], { Z: '#3a5840', G: '#2a4030', O: '#55ff88' }, z.scale);
      corruptionFx?.(ctx, e);
      return;
    }
    s(ctx, e.x, e.y, e.w, e.h);
    const bob = Math.sin(e.anim * 0.06) * 4;
    const p = entityAnchor(e, tplW, tplH, bob);
    blitRows(ctx, p.x, p.y, [
      '.PPPPPPPP.',
      'PPPPPPPPPP',
      'PPOO O OPP',
      'PPPPPPPPPP',
      'PPPPPPPPPP',
      '..PPPPPP..',
      '...PPPP...',
    ], { P: '#280838', O: '#cc00ff' }, p.scale);
    corruptionFx?.(ctx, e);
  }

  function drawBoss(ctx, e, animFrame, helpers = {}) {
    if (e.wave100) {
      drawWave100Boss(ctx, e, animFrame, helpers);
      return;
    }
    if (e.tutorial) {
      drawTrainingBoss(ctx, e, animFrame, helpers);
      return;
    }
    const drawMap = {
      stone_titan: drawStoneTitan,
      shadow_wyrm: drawShadowWyrm,
      frost_colossus: drawFrostColossus,
      void_hermit: drawVoidHermit,
    };
    (drawMap[e.bossId] || drawStoneTitan)(ctx, e, animFrame, helpers);
  }

  function drawCloud(ctx, x, y, scale, color = 'rgba(255,255,255,0.85)') {
    const s = SPRITE * scale;
    blitRows(ctx, x, y, [
      '...WW...',
      '.WWWWWW.',
      'WWWWWWWW',
      '.WWWWWW.',
    ], { W: color }, s);
  }

  function drawParticle(ctx, p) {
    ctx.globalAlpha = Math.min(1, p.life / 20);
    const sz = p.size || 3;
    px(ctx, p.x, p.y, sz, sz, p.color);
    ctx.globalAlpha = 1;
  }

  const SPELL_PROJ = {
    fire: { outer: '#ff6600', mid: '#ff9944', core: '#ffee88', trail: 'rgba(255,120,40,0.45)' },
    ice: { outer: '#66ccff', mid: '#aaddff', core: '#ffffff', trail: 'rgba(120,200,255,0.4)' },
    arc: { outer: '#cc88ff', mid: '#ddaaff', core: '#ffffff', trail: 'rgba(180,120,255,0.42)' },
    dark: { outer: '#8844cc', mid: '#aa66ee', core: '#ddbbff', trail: 'rgba(100,40,180,0.45)' },
    holy: { outer: '#ffe680', mid: '#fff0aa', core: '#ffffff', trail: 'rgba(255,230,120,0.4)' },
    nature: { outer: '#44cc66', mid: '#88ee99', core: '#eeffcc', trail: 'rgba(80,200,100,0.4)' },
  };

  function drawSpellProjectile(ctx, p, frame) {
    const mt = p.magicType || 'arc';
    const style = SPELL_PROJ[mt] || SPELL_PROJ.arc;
    const cx = p.x + (p.w || 16) / 2;
    const cy = p.y + (p.h || 16) / 2;
    const ang = Math.atan2(p.vy || 0, p.vx || 1);
    const pulse = 0.82 + Math.sin((frame + (p.seed || 0)) * 0.38) * 0.18;
    const r = 7 * pulse;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);

    const trail = ctx.createLinearGradient(-26, 0, r, 0);
    trail.addColorStop(0, 'rgba(255,255,255,0)');
    trail.addColorStop(0.35, style.trail);
    trail.addColorStop(1, style.mid);
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(-22, -r * 0.35);
    ctx.quadraticCurveTo(-6, 0, r + 2, 0);
    ctx.quadraticCurveTo(-6, 0, -22, r * 0.35);
    ctx.closePath();
    ctx.fill();

    if (mt === 'fire') {
      for (let i = 0; i < 3; i++) {
        const fx = -8 - i * 5;
        const fy = Math.sin((frame + i * 3) * 0.5) * (2 + i);
        ellipse(ctx, fx, fy, 3 + i, 4 + i * 0.5, i === 0 ? style.core : style.mid);
      }
    } else if (mt === 'ice') {
      ctx.fillStyle = style.mid;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(r * 0.2, 0);
        ctx.lineTo(-4 - i * 2, -3 - i);
        ctx.lineTo(-2 - i * 2, 3 + i);
        ctx.closePath();
        ctx.fill();
      }
    } else if (mt === 'nature') {
      ctx.strokeStyle = style.mid;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-4, 0, 5, -1.2, 1.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.quadraticCurveTo(-14, -6, -10, 2);
      ctx.stroke();
    } else if (mt === 'dark' && p.homing) {
      ctx.strokeStyle = 'rgba(160,80,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5 + Math.sin(frame * 0.2) * 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mt === 'holy') {
      ctx.strokeStyle = 'rgba(255,240,160,0.5)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const a = (frame * 0.08 + i) * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r + 2), Math.sin(a) * (r + 2));
        ctx.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
        ctx.stroke();
      }
    } else if (mt === 'arc') {
      ctx.strokeStyle = style.core;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-10, -r * 0.5);
      ctx.lineTo(r, 0);
      ctx.lineTo(-10, r * 0.5);
      ctx.stroke();
    }

    const orb = ctx.createRadialGradient(-1, -1, 0, 0, 0, r);
    orb.addColorStop(0, style.core);
    orb.addColorStop(0.45, style.mid);
    orb.addColorStop(1, style.outer);
    ellipse(ctx, 0, 0, r, r * 0.92, orb);
    ellipse(ctx, -2, -2, r * 0.35, r * 0.3, 'rgba(255,255,255,0.75)');

    ctx.restore();
  }

  function drawCastBurst(ctx, p) {
    const style = SPELL_PROJ[p.magicType] || SPELL_PROJ.arc;
    const t = 1 - p.life / (p.maxLife || 12);
    const r = 6 + t * 22;
    ctx.globalAlpha = 1 - t;
    ellipse(ctx, p.x, p.y, r, r * 0.85, `rgba(255,255,255,${0.12 * (1 - t)})`);
    ellipse(ctx, p.x, p.y, r * 0.55, r * 0.48, style.trail);
    fillCircle(ctx, p.x, p.y, 4 * (1 - t * 0.5), style.core, null);
    ctx.globalAlpha = 1;
  }

  function fillCircle(ctx, x, y, r, fill, stroke, sw = 2) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
  }

  const FONT = '"Fredoka", "Nunito", sans-serif';
  const FONT_UI = '"Nunito", sans-serif';

  return {
    setup,
    fill,
    px,
    ellipse,
    shadow,
    eye,
    limb,
    roundRect,
    blitRows,
    blitList,
    resolveHeroLook,
    drawHero,
    drawFamilyMember,
    drawTrainingPerson,
    drawEnemy,
    drawBoss,
    drawCloud,
    drawParticle,
    drawSpellProjectile,
    drawCastBurst,
    shiftColor,
    FONT,
    FONT_UI,
    SPRITE,
  };
})();
