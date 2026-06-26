/* Character rig — shared humanoid models & keyframe animations */

window.CharacterRig = (() => {
  'use strict';

  const PI = Math.PI;
  const DOWN = PI / 2;

  function snap(v) { return v; }

  function prepCtx(ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  }

  function fillCircle(ctx, x, y, r, fill, stroke, sw = 2.2) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, r), 0, PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
  }

  function fillEllipse(ctx, x, y, rx, ry, fill, stroke, sw = 2.2) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
  }

  function fillRoundRect(ctx, x, y, w, h, rad, fill, stroke, sw = 2) {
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

  function strokePath(ctx, stroke, sw = 2.2) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = sw;
    ctx.stroke();
  }

  function drawCartoonEye(ctx, x, y, r, color, glow = false) {
    fillCircle(ctx, x, y, r + 0.8, '#fff', color, 1.6);
    fillCircle(ctx, x + r * 0.15, y + r * 0.12, r * 0.55, color, null);
    fillCircle(ctx, x - r * 0.22, y - r * 0.28, r * 0.22, '#fff', null);
    if (glow) fillCircle(ctx, x, y, r * 0.35, '#ff99ff', null);
  }

  function drawHairSide(ctx, hx, hy, hw, hh, c, look) {
    const hs = look.hairStyle || 'short';
    if (hs === 'long') {
      fillRoundRect(ctx, hx - hw * 0.5, hy + hh * 0.06, hw * 0.18, hh * 0.52, 5, c.hair, c.outline, 1.4);
    } else if (hs === 'spiky') {
      for (let i = 0; i < 3; i++) {
        const ox = hx - hw * 0.08 + i * hw * 0.14;
        ctx.beginPath();
        ctx.moveTo(ox, hy - hh * 0.22);
        ctx.quadraticCurveTo(ox + hw * 0.04, hy - hh * 0.58, ox + hw * 0.12, hy - hh * 0.32);
        ctx.fillStyle = c.hair;
        ctx.fill();
        strokePath(ctx, c.outline, 1.2);
      }
    } else if (hs === 'ponytail') {
      fillRoundRect(ctx, hx - hw * 0.44, hy + hh * 0.02, hw * 0.2, hh * 0.34, 5, c.hair, c.outline, 1.4);
    } else if (hs === 'buzz') {
      fillEllipse(ctx, hx + hw * 0.02, hy - hh * 0.18, hw * 0.42, hh * 0.14, shiftColor(c.hair, 0.08), null);
    }
  }

  function drawHairFront(ctx, hx, hy, hw, hh, c, look) {
    const hs = look.hairStyle || 'short';
    fillEllipse(ctx, hx, hy - hh * 0.28, hw * 0.56, hh * 0.34, c.hair, c.outline, 1.8);
    if (hs === 'long') {
      fillRoundRect(ctx, hx - hw * 0.48, hy + hh * 0.02, hw * 0.2, hh * 0.5, 5, c.hair, c.outline, 1.4);
      fillRoundRect(ctx, hx + hw * 0.28, hy + hh * 0.02, hw * 0.2, hh * 0.5, 5, c.hair, c.outline, 1.4);
    } else if (hs === 'spiky') {
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(hx + i * hw * 0.12, hy - hh * 0.38);
        ctx.quadraticCurveTo(hx + i * hw * 0.14, hy - hh * 0.78, hx + i * hw * 0.08 + 3, hy - hh * 0.52);
        ctx.fillStyle = c.hair;
        ctx.fill();
        strokePath(ctx, c.outline, 1.2);
      }
    } else if (hs === 'ponytail') {
      fillRoundRect(ctx, hx + hw * 0.34, hy - hh * 0.02, hw * 0.16, hh * 0.42, 4, c.hair, c.outline, 1.4);
    }
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function ease(t) { return t * t * (3 - 2 * t); }
  function easeIn(t) { return t * t; }
  function easeOut(t) { return 1 - (1 - t) * (1 - t); }
  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; }
  function pickEase(t, mode) {
    if (mode === 'in') return easeIn(t);
    if (mode === 'out') return easeOut(t);
    if (mode === 'snap') return easeOutBack(clamp(t, 0, 1));
    if (mode === 'inout') return easeInOut(t);
    return ease(t);
  }
  function shiftColor(color, amount) {
    if (!color || color[0] !== '#') return color;
    const h = color.slice(1);
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
    return `rgb(${c(r)},${c(g)},${c(b)})`;
  }

  function corruptTint(color, amount = 0.14) {
    if (!color || color[0] !== '#') return color;
    const h = color.slice(1);
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const mix = (v, t) => Math.max(0, Math.min(255, Math.round(v * (1 - t) + t * 255)));
    return `rgb(${mix(r, amount * 0.55)},${mix(g, amount * 0.75)},${mix(b, amount * 0.35)})`;
  }

  function joint(x, y, len, ang) {
    return { x: x + Math.cos(ang) * len, y: y + Math.sin(ang) * len };
  }

  /** Shared body proportions — longer midsection, shorter legs */
  const BODY = {
    legShare: 0.45,
    torsoShare: 0.32,
    headShare: 0.148,
    thighRatio: 0.52,
    hipSpread: 0.13,
    legSpread: 0.15,
    shoulderW: 0.78,
    hipW: 0.76,
    shoulderWFront: 0.74,
    hipWFront: 0.74,
    sideBack: 0.18,
    sideChest: 0.08,
    sideBelly: 0.33,
    bellyBulge: 0.075,
    limbR: 0.108,
    armR: 0.098,
  };

  function solveKneeIK(hip, foot, thighLen, calfLen) {
    const dx = foot.x - hip.x;
    const dy = foot.y - hip.y;
    let d = Math.hypot(dx, dy);
    const maxL = Math.max(0.01, thighLen + calfLen - 0.01);
    const minL = Math.max(0.01, Math.abs(thighLen - calfLen) + 0.01);
    d = clamp(d, minL, maxL);
    const a = Math.max(0.01, thighLen);
    const b = Math.max(0.01, calfLen);
    const c = d;
    const denom = 2 * a * c;
    if (denom <= 0) return { x: hip.x, y: foot.y - 0.01 };
    const cosHip = clamp((a * a + c * c - b * b) / denom, -1, 1);
    const base = Math.atan2(dy, dx);
    const hipToKnee = base - Math.acos(cosHip);
    const x = hip.x + Math.cos(hipToKnee) * a;
    const y = hip.y + Math.sin(hipToKnee) * a;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: hip.x, y: hip.y + a };
    return { x, y };
  }

  function layoutBody(pw, ph, profile, footY, breathe = 1) {
    const limb = profile.limb || 1;
    const hipY = footY - ph * BODY.legShare;
    const shoulderY = hipY - ph * BODY.torsoShare * breathe;
    const headY = shoulderY - ph * BODY.headShare;
    const legSpan = Math.max(8, ph * BODY.legShare - 2);
    const thighLen = legSpan * BODY.thighRatio * limb;
    const calfLen = legSpan * (1 - BODY.thighRatio) * limb;
    const torsoH = ph * BODY.torsoShare * breathe;
    return {
      hipY,
      shoulderY,
      headY,
      torsoH,
      thighLen,
      calfLen,
      footLen: pw * 0.2,
      upperArm: torsoH * 0.44 * limb,
      foreArm: torsoH * 0.4 * limb,
      limbR: Math.max(3.8, pw * BODY.limbR * limb),
      armR: Math.max(3, pw * BODY.armR * limb),
      legSpread: pw * BODY.legSpread,
    };
  }

  /** Pose: lean, sway, hipShift, headTilt, lThigh, lKnee, rThigh, rKnee, lUpper, lElbow, rUpper, rElbow (knee/elbow = relative bend) */
  const D = DOWN;
  function P(v) {
    return {
      lean: v[0] ?? 0, sway: v[1] ?? 0, hipShift: v[2] ?? 0, headTilt: v[3] ?? 0,
      lThigh: v[4] ?? D, lKnee: v[5] ?? 0.12, rThigh: v[6] ?? D, rKnee: v[7] ?? 0.12,
      lUpper: v[8] ?? D + 0.3, lElbow: v[9] ?? 0.35, rUpper: v[10] ?? D - 0.3, rElbow: v[11] ?? 0.35,
    };
  }

  function mixP(a, b, t) {
    const e = ease(clamp(t, 0, 1));
    const o = {};
    Object.keys(a).forEach(k => { o[k] = lerp(a[k], b[k], e); });
    return o;
  }

  const STAND = P([0, 0, 0, 0, D + 0.02, 0.1, D - 0.02, 0.1, D + 0.32, 0.32, D - 0.32, 0.3]);

  function idlePose(t) {
    const b = Math.sin(t * 0.055);
    const b2 = Math.sin(t * 0.035 + 1.2);
    return P([
      0, b * 0.35, b2 * 0.3, b * 0.006,
      D + 0.02 + b * 0.008, 0.1 + b * 0.018, D - 0.02 - b * 0.008, 0.1 - b * 0.018,
      D + 0.3 + b * 0.05, 0.3 + b * 0.025, D - 0.3 - b * 0.05, 0.28 - b * 0.025,
    ]);
  }

  function runPose(t) {
    const s = Math.sin(t * 0.38);
    const c = Math.cos(t * 0.38);
    return P([
      0.05 + c * 0.02, s * 0.4, s * 0.65, s * 0.012,
      D + s * 0.28, 0.16 + Math.max(0, -s) * 0.42, D - s * 0.28, 0.16 + Math.max(0, s) * 0.42,
      D - s * 0.3 + 0.18, 0.42 + Math.abs(s) * 0.06, D + s * 0.3 - 0.18, 0.4 + Math.abs(s) * 0.06,
    ]);
  }

  function jumpPose(vy) {
    if (vy < -1.2) {
      return P([-0.04, 0, 0, -0.02, D - 0.2, 0.58, D - 0.14, 0.52, D - 0.78, 0.48, D - 0.7, 0.42]);
    }
    if (vy > 1.2) {
      return P([0.06, 0, 0, 0.02, D + 0.18, 0.38, D + 0.12, 0.32, D + 0.22, 0.52, D + 0.15, 0.46]);
    }
    return P([0, 0, 0, 0, D + 0.04, 0.22, D - 0.04, 0.2, D - 0.32, 0.32, D - 0.26, 0.3]);
  }

  function dashPose(p) {
    return mixP(STAND, P([
      0.2, 0, -1.4, 0.02,
      D + 0.42, 0.38, D - 0.12, 0.14, D + 0.08, 0.28, D - 0.88, 0.38,
    ]), easeOut(p));
  }

  function crouchPose() {
    return P([0.06, 0, 0.4, 0.04, D + 0.58, 0.78, D + 0.5, 0.68, D + 0.48, 0.58, D + 0.38, 0.52]);
  }

  function blockPose(t) {
    const b = Math.sin(t * 0.08) * 0.015;
    return P([
      -0.04, 0, 0, 0, D + 0.12, 0.28, D + 0.08, 0.25,
      D - 0.1, 0.95, D - 0.45, 1.05 + b,
    ]);
  }

  function chargePose(t, amount) {
    const shake = Math.sin(t * 0.28) * amount * 0.012;
    return mixP(STAND, P([
      -0.05 + shake, 0, 0, 0.02,
      D + 0.42 + amount * 0.18, 0.55 + amount * 0.2, D + 0.38 + amount * 0.15, 0.5 + amount * 0.18,
      D - 0.85 - amount * 0.35, 0.45, D - 0.75 - amount * 0.3, 0.42,
    ]), 0.35 + amount * 0.55);
  }

  function attackPose(p, heavy) {
    if (p < 0.28) {
      const t = easeIn(p / 0.28);
      return mixP(STAND, P([
        -0.1, 0, 0, -0.012,
        D + 0.06, 0.14, D - 0.02, 0.11,
        D + 0.22, 0.36, D - (heavy ? 1.22 : 1.02), heavy ? 0.4 : 0.3,
      ]), t);
    }
    if (p < 0.48) {
      const s = easeOut((p - 0.28) / 0.2);
      return mixP(
        P([-0.1, 0, 0, -0.012, D + 0.06, 0.14, D - 0.02, 0.11, D + 0.22, 0.36, D - 1.02, 0.3]),
        P([0.14, 0.42, 0.85, 0.02, D + 0.1, 0.16, D + 0.04, 0.13, D + 0.12, 0.46, D + (heavy ? 0.62 : 0.52), heavy ? 0.78 : 0.68]),
        s,
      );
    }
    return mixP(
      P([0.1, 0.3, 0.15, 0.008, D + 0.07, 0.13, D - 0.01, 0.1, D + 0.2, 0.44, D + 0.4, 0.56]),
      STAND,
      ease((p - 0.48) / 0.52),
    );
  }

  function spellCastPose(p) {
    if (p < 0.32) {
      const t = easeIn(p / 0.32);
      return mixP(STAND, P([
        -0.07, 0, 0, 0.012,
        D + 0.08, 0.15, D - 0.02, 0.12,
        D + 0.18, 0.34, D - 1.28, 0.52,
      ]), t);
    }
    if (p < 0.52) {
      const s = easeOut((p - 0.32) / 0.2);
      return mixP(
        P([-0.07, 0, 0, 0.012, D + 0.08, 0.15, D - 0.02, 0.12, D + 0.18, 0.34, D - 1.28, 0.52]),
        P([0.05, 0.22, 0.35, 0.018, D + 0.1, 0.17, D + 0.03, 0.13, D + 0.08, 0.4, D - 0.62, 0.42]),
        s,
      );
    }
    return mixP(
      P([0.04, 0.12, 0.05, 0.01, D + 0.08, 0.14, D - 0.01, 0.11, D + 0.1, 0.38, D - 0.38, 0.34]),
      STAND,
      ease((p - 0.52) / 0.48),
    );
  }

  function hurtPose(remaining) {
    const f = clamp((remaining || 0) / 10, 0, 1);
    return mixP(STAND, P([
      -0.1, -1, -0.8, -0.02,
      D + 0.12, 0.28, D + 0.08, 0.25, D + 0.12, 0.38, D - 0.05, 0.32,
    ]), f);
  }

  function resolvePose(entity) {
    const anim = entity.anim || 'idle';
    const t = entity.animTimer || 0;

    if ((anim === 'attack' || anim === 'heavy') && entity.attackTimer > 0) {
      const max = entity.attackMax || (anim === 'heavy' ? 20 : 14);
      return attackPose(1 - entity.attackTimer / max, anim === 'heavy');
    }
    if (anim === 'cast' && entity.attackTimer > 0) {
      const max = entity.attackMax || 20;
      return spellCastPose(1 - entity.attackTimer / max);
    }
    if (anim === 'charge') return chargePose(t, entity.chargeProgress || 0);
    if (anim === 'hurt') return hurtPose(entity.hurtTimer || 8);
    if (anim === 'jump') return jumpPose(entity.vy || 0);
    if (anim === 'dash') {
      const max = entity.dashMax || 10;
      const p = 1 - clamp((entity.dashTimer || 0) / max, 0, 1);
      return dashPose(p);
    }
    if (anim === 'crouch') return crouchPose();
    if (anim === 'block') return blockPose(t);
    if (anim === 'run') {
      if (entity.kind === 'enemy') {
        const spd = clamp(Math.abs(entity.vx || 0) / 1.15, 0.35, 2.2);
        return runPose(t * spd * 0.72);
      }
      return runPose(t);
    }
    if (entity.flash > 0) return hurtPose(entity.flash);
    if (entity.kind === 'enemy') return idlePose(entity.anim || 0);
    return idlePose(t);
  }

  function bodyBob(entity) {
    const anim = entity.anim || 'idle';
    const t = entity.animTimer || 0;
    if (anim === 'run') {
      const spd = entity.kind === 'enemy' ? clamp(Math.abs(entity.vx || 0) / 1.15, 0.35, 2.2) : 1;
      return Math.sin(t * 0.38 * spd) * 1 * (entity.kind === 'enemy' ? spd * 0.85 : 0.9);
    }
    if (anim === 'idle') return Math.sin(t * 0.055) * 0.4;
    return 0;
  }

  function resolveView(entity) {
    if (entity.forceView) return entity.forceView;
    const anim = entity.anim || 'idle';
    const moving = Math.abs(entity.vx || 0) > 0.08;
    if (entity.crouching) return 'side';
    if (['run', 'jump', 'dash', 'attack', 'heavy', 'cast', 'crouch', 'hurt'].includes(anim)) return 'side';
    if (anim === 'idle' && moving) return 'side';
    return 'front';
  }

  function frontStandingPose(t, entity) {
    const anim = entity.anim || 'idle';
    if (anim === 'block') {
      const b = Math.sin(t * 0.08) * 0.012;
      return { breathe: 0, armRaise: 0.9 + b, lean: -0.04, knee: 0.1, headBob: 0 };
    }
    if (anim === 'charge') {
      const amt = entity.chargeProgress || 0;
      const shake = Math.sin(t * 0.28) * amt * 0.018;
      return { breathe: shake, armRaise: -0.4 - amt * 0.3, lean: -0.07 - amt * 0.05, knee: 0.18 + amt * 0.22, headBob: shake * 8 };
    }
    if (anim === 'hurt') {
      return { breathe: 0, armRaise: 0.2, lean: -0.1, knee: 0.08, headBob: -2 };
    }
    const b = Math.sin(t * 0.065);
    return { breathe: b, armRaise: 0, lean: 0, knee: 0.1 + b * 0.02, headBob: b * 1.4, armSwing: b * 0.06 };
  }

  const PROFILES = {
    hero: (look = {}) => ({
      shoulder: 1.05,
      limb: 1.02,
      head: 1.02,
      palette: {
        skin: look.skin || '#6ec0f5',
        skinDark: shiftColor(look.skin || '#6ec0f5', -0.14),
        suit: look.body || '#2488ee',
        suitDark: shiftColor(look.body || '#2488ee', -0.24),
        suitLight: look.trim || '#78ccff',
        hair: look.hair || '#1a5088',
        eye: look.eyes || '#081628',
        boot: shiftColor(look.body || '#2488ee', -0.38),
        glove: shiftColor(look.body || '#2488ee', -0.08),
        accent: look.trim || '#a8dcff',
        outline: '#0a2848',
      },
      look,
      outfit: 'hero',
    }),
    training: (look = {}) => ({
      shoulder: 0.98,
      limb: 0.95,
      head: 1,
      palette: {
        skin: look.skin || '#deb887',
        skinDark: shiftColor(look.skin || '#deb887', -0.12),
        suit: look.body || '#6a6a88',
        suitDark: shiftColor(look.body || '#6a6a88', -0.18),
        suitLight: look.trim || '#8888aa',
        hair: look.hair || '#3a2818',
        eye: look.eyes || '#2244aa',
        boot: '#4a4a62',
        glove: shiftColor(look.body || '#6a6a88', -0.1),
        accent: look.trim || '#aaaacc',
        outline: '#2a2a38',
      },
      look,
      outfit: 'cloth',
    }),
    corrupted: (look = {}, role = 'grunt') => {
      const base = PROFILES.training(look);
      const p = base.palette;
      return {
        ...base,
        corrupted: true,
        enemyRole: role,
        palette: {
          ...p,
          skin: corruptTint(p.skin, 0.12),
          skinDark: corruptTint(p.skinDark, 0.18),
          suit: corruptTint(p.suit, 0.08),
          suitDark: corruptTint(p.suitDark, 0.12),
          eye: '#bb66ff',
          accent: '#8844cc',
        },
        outfit: 'cloth',
      };
    },
    grunt: () => ({
      shoulder: 1,
      limb: 1,
      head: 0.98,
      palette: { skin: '#8a9888', skinDark: '#6a7868', suit: '#6a7888', suitDark: '#4a5868', suitLight: '#8898a8', hair: '#3a4048', eye: '#111', boot: '#3a4048', glove: '#5a6878', accent: '#e53935', outline: '#1a2028' },
      outfit: 'grunt',
    }),
    skirmisher: () => ({
      shoulder: 0.92,
      limb: 0.95,
      head: 0.95,
      palette: { skin: '#6ab880', skinDark: '#4a9858', suit: '#3a9860', suitDark: '#287848', suitLight: '#5ac880', hair: '#1a3828', eye: '#111', boot: '#1a4830', glove: '#287848', accent: '#ffd700', outline: '#0a2818' },
      outfit: 'hood',
    }),
    elite: () => ({
      shoulder: 1.12,
      limb: 1.08,
      head: 1.05,
      palette: { skin: '#b898d8', skinDark: '#9878b8', suit: '#8040b8', suitDark: '#602898', suitLight: '#a060d8', hair: '#402060', eye: '#220044', boot: '#402060', glove: '#602898', accent: '#ffd700', outline: '#200838' },
      outfit: 'elite',
    }),
    blocker: () => ({
      shoulder: 1.35,
      limb: 1.1,
      head: 1,
      palette: { skin: '#8898a8', skinDark: '#687888', suit: '#5a7080', suitDark: '#405868', suitLight: '#7890a0', hair: '#384858', eye: '#111', boot: '#384858', glove: '#506878', accent: '#4488cc', outline: '#182028' },
      outfit: 'blocker',
    }),
    bow: () => ({
      shoulder: 0.95,
      limb: 0.98,
      head: 1,
      palette: { skin: '#c8a878', skinDark: '#a88858', suit: '#8a6840', suitDark: '#684820', suitLight: '#aa8858', hair: '#503818', eye: '#111', boot: '#503818', glove: '#684820', accent: '#ffaa44', outline: '#281808' },
      outfit: 'bow',
    }),
    bomber: () => ({
      shoulder: 1.05,
      limb: 1,
      head: 1.02,
      palette: { skin: '#d89868', skinDark: '#b87848', suit: '#a85830', suitDark: '#884018', suitLight: '#c87848', hair: '#482810', eye: '#111', boot: '#482810', glove: '#884018', accent: '#ff6600', outline: '#281008' },
      outfit: 'bomber',
    }),
    duelist: () => ({
      shoulder: 1,
      limb: 1.02,
      head: 1,
      palette: { skin: '#c8a888', skinDark: '#a88868', suit: '#886048', suitDark: '#684030', suitLight: '#a88058', hair: '#402818', eye: '#111', boot: '#402818', glove: '#684030', accent: '#ffd700', outline: '#281808' },
      outfit: 'duelist',
    }),
    family: (m) => ({
      shoulder: m.small ? 0.86 : 1,
      limb: m.small ? 0.9 : 1,
      head: m.small ? 0.92 : 1,
      palette: {
        skin: m.skin,
        skinDark: shiftColor(m.skin, -0.12),
        suit: m.body,
        suitDark: shiftColor(m.body, -0.2),
        suitLight: m.trim,
        hair: m.hair,
        eye: '#1a1a2e',
        boot: shiftColor(m.body, -0.28),
        glove: shiftColor(m.body, -0.08),
        accent: m.trim,
        outline: shiftColor(m.body, -0.35),
      },
      look: { hair: m.hair, eyes: '#1a1a2e', hairStyle: m.longHair ? 'long' : 'short' },
      outfit: 'cloth',
    }),
  };

  function drawCapsule(ctx, x1, y1, x2, y2, r, fill, outline) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.5) {
      fillCircle(ctx, x1, y1, r, fill, outline, 2);
      return;
    }
    const nx = (-dy / len) * r;
    const ny = (dx / len) * r;
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, shiftColor(fill, 0.06));
    grad.addColorStop(0.55, fill);
    grad.addColorStop(1, shiftColor(fill, -0.1));
    if (outline) {
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.moveTo(x1 + nx, y1 + ny);
      ctx.lineTo(x2 + nx, y2 + ny);
      ctx.lineTo(x2 - nx, y2 - ny);
      ctx.lineTo(x1 - nx, y1 - ny);
      ctx.closePath();
      ctx.fill();
      fillCircle(ctx, x1, y1, r + 1.2, outline, null);
      fillCircle(ctx, x2, y2, r + 1.2, outline, null);
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * 0.88, y1 + ny * 0.88);
    ctx.lineTo(x2 + nx * 0.88, y2 + ny * 0.88);
    ctx.lineTo(x2 - nx * 0.88, y2 - ny * 0.88);
    ctx.lineTo(x1 - nx * 0.88, y1 - ny * 0.88);
    ctx.closePath();
    ctx.fill();
    fillCircle(ctx, x1, y1, r, grad, null);
    fillCircle(ctx, x2, y2, r, grad, null);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(x1 + nx * 0.35, y1 + ny * 0.35);
    ctx.lineTo(x2 + nx * 0.35, y2 + ny * 0.35);
    ctx.lineTo(x2 - nx * 0.15, y2 - ny * 0.15);
    ctx.lineTo(x1 - nx * 0.15, y1 - ny * 0.15);
    ctx.closePath();
    ctx.fill();
  }

  function px(ctx, x, y, w, h, color) {
    if (!color || w <= 0 || h <= 0) return;
    fillRoundRect(ctx, x, y, w, h, Math.min(w, h) * 0.35, color, null);
  }

  function drawFoot(ctx, x, y, pw, colors) {
    const fw = Math.max(11, pw * 0.4);
    const fh = Math.max(7, pw * 0.2);
    const fx = x + fw * 0.15;
    const fy = y - fh * 0.55;
    fillEllipse(ctx, fx + fw * 0.35, fy, fw * 0.58, fh * 0.62, colors.boot, colors.outline, 1.8);
    fillEllipse(ctx, fx + fw * 0.72, fy - fh * 0.08, fw * 0.14, fh * 0.18, colors.suitLight, null);
    ctx.beginPath();
    ctx.moveTo(fx, fy + fh * 0.35);
    ctx.lineTo(fx + fw * 0.95, fy + fh * 0.2);
    ctx.strokeStyle = shiftColor(colors.boot, -0.15);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawHand(ctx, x, y, r, colors) {
    fillCircle(ctx, x, y, r + 1.2, colors.glove, colors.outline, 1.8);
    fillCircle(ctx, x - r * 0.15, y - r * 0.2, r * 0.35, shiftColor(colors.glove, 0.12), null);
    fillCircle(ctx, x + r * 0.55, y + r * 0.05, r * 0.28, colors.skin, null);
  }

  function drawHead(ctx, cx, cy, pw, ph, profile, pose) {
    const c = profile.palette;
    const look = profile.look || {};
    const tilt = (pose.headTilt || 0) * 5;
    const hy = cy + tilt;
    const depth = pw * 0.27 * profile.head;
    const hh = Math.max(15, ph * 0.145 * profile.head);
    const backX = cx - depth * 0.58;
    const faceX = cx + depth * 0.14;

    fillEllipse(ctx, backX + depth * 0.1, hy + hh * 0.1, depth * 1.05, hh * 0.5, c.hair, c.outline, 2);
    fillEllipse(ctx, faceX, hy + hh * 0.16, depth * 0.78, hh * 0.48, c.skin, c.outline, 2);
    fillEllipse(ctx, cx - depth * 0.05, hy - hh * 0.06, depth * 0.92, hh * 0.3, c.hair, null);
    drawHairSide(ctx, cx, hy, depth * 2.1, hh, c, look);
    fillEllipse(ctx, backX + depth * 0.45, hy + hh * 0.2, depth * 0.32, hh * 0.32, c.skinDark, null);
    fillEllipse(ctx, faceX + depth * 0.08, hy + hh * 0.04, depth * 0.18, hh * 0.22, shiftColor(c.skin, 0.08), null);
    drawCartoonEye(ctx, faceX + depth * 0.3, hy + hh * 0.18, Math.max(2.1, depth * 0.17), c.eye, profile.corrupted);
    fillEllipse(ctx, faceX + depth * 0.5, hy + hh * 0.27, depth * 0.12, hh * 0.07, c.skinDark, null);
    ctx.beginPath();
    ctx.moveTo(faceX + depth * 0.38, hy + hh * 0.38);
    ctx.quadraticCurveTo(faceX + depth * 0.02, hy + hh * 0.5, backX + depth * 0.2, hy + hh * 0.36);
    ctx.strokeStyle = shiftColor(c.skin, -0.14);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    fillRoundRect(ctx, backX + depth * 0.35, hy + hh * 0.4, depth * 0.42, hh * 0.1, 3, c.skin, null);
  }

  function drawHeadFront(ctx, cx, cy, pw, ph, profile) {
    const hw = Math.max(14, pw * 0.52 * profile.head);
    const hh = Math.max(16, ph * 0.155 * profile.head);
    const c = profile.palette;
    const look = profile.look || {};
    const hx = cx;
    const hy = cy;

    fillEllipse(ctx, hx, hy + hh * 0.04, hw * 0.54, hh * 0.58, shiftColor(c.hair, -0.06), null);
    fillEllipse(ctx, hx, hy + hh * 0.06, hw * 0.5, hh * 0.54, c.skin, c.outline, 2.2);
    drawHairFront(ctx, hx, hy, hw, hh, c, look);
    fillEllipse(ctx, hx - hw * 0.14, hy + hh * 0.04, hw * 0.12, hh * 0.34, shiftColor(c.skin, 0.1), null);
    drawCartoonEye(ctx, hx - hw * 0.18, hy + hh * 0.12, Math.max(2.4, hw * 0.075), c.eye, profile.corrupted);
    drawCartoonEye(ctx, hx + hw * 0.12, hy + hh * 0.12, Math.max(2.4, hw * 0.075), c.eye, profile.corrupted);
    ctx.beginPath();
    ctx.arc(hx, hy + hh * 0.34, hw * 0.14, 0.2, PI - 0.2);
    ctx.strokeStyle = shiftColor(c.skin, -0.16);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    fillEllipse(ctx, hx, hy + hh * 0.22, hw * 0.08, hh * 0.05, shiftColor(c.skin, -0.08), null);
  }

  function drawTorsoSidePath(ctx, cx, shoulderY, hipY, pw, leanX) {
    const h = hipY - shoulderY;
    const back = cx - pw * BODY.sideBack + leanX * 0.35;
    const chest = cx + pw * BODY.sideChest + leanX;
    const belly = cx + pw * BODY.sideBelly + leanX * 0.48;
    const upperMid = shoulderY + h * 0.26;
    const bellyPeak = shoulderY + h * 0.6;
    ctx.beginPath();
    ctx.moveTo(back + pw * 0.1, shoulderY - 1);
    ctx.quadraticCurveTo(back - 1, shoulderY + h * 0.14, back, hipY - h * 0.05);
    ctx.quadraticCurveTo(belly + 2, bellyPeak + 3, belly - 1, hipY - 1);
    ctx.quadraticCurveTo(belly + 4, bellyPeak - h * 0.08, chest + 2, upperMid);
    ctx.quadraticCurveTo(chest + 3, shoulderY + 3, back + pw * 0.12, shoulderY);
    ctx.closePath();
  }

  function drawTorsoPath(ctx, cx, shoulderY, hipY, topW, hipW, leanX) {
    const midY = (shoulderY + hipY) / 2;
    const bulge = Math.max(topW, hipW) * BODY.bellyBulge;
    ctx.beginPath();
    ctx.moveTo(cx - topW / 2 + leanX, shoulderY + 2);
    ctx.quadraticCurveTo(cx + leanX, shoulderY - 5, cx + topW / 2 + leanX, shoulderY + 2);
    ctx.quadraticCurveTo(cx + hipW / 2 + bulge - leanX * 0.1 + 2, midY + 2, cx + hipW / 2 - leanX * 0.3, hipY);
    ctx.quadraticCurveTo(cx - leanX * 0.08, hipY + 5, cx - hipW / 2 - leanX * 0.3, hipY);
    ctx.quadraticCurveTo(cx - hipW / 2 - bulge - leanX * 0.1 - 2, midY + 2, cx - topW / 2 + leanX, shoulderY + 2);
    ctx.closePath();
  }

  function drawTorsoFront(ctx, cx, shoulderY, hipY, pw, breathe, profile) {
    const c = profile.palette;
    const topW = pw * BODY.shoulderWFront * profile.shoulder * breathe;
    const hipW = pw * BODY.hipWFront * breathe;
    drawTorsoPath(ctx, cx, shoulderY, hipY, topW, hipW, 0);
    const grad = ctx.createLinearGradient(cx - topW / 2, shoulderY, cx + topW / 2, hipY);
    grad.addColorStop(0, c.suitLight);
    grad.addColorStop(0.45, c.suit);
    grad.addColorStop(1, c.suitDark);
    ctx.fillStyle = grad;
    ctx.fill();
    strokePath(ctx, c.outline, 2.2);
    fillEllipse(ctx, cx, (shoulderY + hipY) / 2 + 4, hipW * 0.22, (hipY - shoulderY) * 0.18, 'rgba(255,255,255,0.12)', null);
    fillRoundRect(ctx, cx - topW * 0.11, shoulderY + 6, topW * 0.22, (hipY - shoulderY) * 0.38, 4, 'rgba(255,255,255,0.14)', null);
    fillRoundRect(ctx, cx - pw * 0.12, hipY - 6, pw * 0.24, 6, 3, c.accent, c.outline, 1.2);
    if (profile.enemyRole === 'bomber') {
      fillCircle(ctx, cx, shoulderY - 6, 5, '#ff8800', '#ff4400', 1.5);
      fillCircle(ctx, cx, shoulderY - 9, 2, '#ffff88', null);
    }
  }

  function drawFrontLeg(ctx, cx, hipY, footY, r, thighLen, calfLen, kneeAmt, colors, back) {
    const spread = back ? -2.5 : 2.5;
    const hip = { x: cx + spread, y: hipY };
    const foot = { x: cx + spread * 0.22, y: footY - 2 };
    const knee = solveKneeIK(hip, foot, thighLen, calfLen);
    const suit = back ? colors.suitDark : colors.suit;
    const suitLight = back ? colors.suitDark : colors.suitLight;
    drawCapsule(ctx, hip.x, hip.y, knee.x, knee.y, r, suit, colors.outline);
    drawCapsule(ctx, knee.x, knee.y, foot.x, foot.y, r - 0.35, suitLight, null);
    drawFoot(ctx, foot.x - pwFoot(r) * 0.35, footY, r * 5.5, colors);
  }

  function pwFoot(r) { return Math.max(8, r * 2.2); }

  function drawFrontArm(ctx, cx, shoulderY, fp, colors, back, profile, pw, layout) {
    const raise = fp.armRaise || 0;
    const swing = (fp.armSwing || 0) * (back ? -1 : 1);
    const r = Math.max(3.2, pw * 0.092 * profile.limb);
    const upper = layout.upperArm;
    const fore = layout.foreArm;
    let elbow;
    let hand;

    if (raise > 0.45) {
      const cxOff = back ? -pw * 0.06 : pw * 0.06;
      elbow = { x: cx + cxOff, y: shoulderY + upper * 0.55 };
      hand = { x: cx + (back ? -pw * 0.14 : pw * 0.14), y: shoulderY - upper * 0.15 };
    } else if (raise < -0.15) {
      elbow = { x: cx + swing * 6, y: shoulderY + upper * 0.5 };
      hand = { x: cx + (back ? -pw * 0.1 : pw * 0.1) + swing * 4, y: shoulderY + upper + fore * 0.35 };
    } else {
      elbow = { x: cx + swing * 5, y: shoulderY + upper * 0.92 };
      hand = { x: cx + swing * 8, y: shoulderY + upper + fore * 0.85 };
    }

    const suit = back ? colors.suitDark : colors.suit;
    drawCapsule(ctx, cx, shoulderY + 2, elbow.x, elbow.y, r, suit, colors.outline);
    drawCapsule(ctx, elbow.x, elbow.y, hand.x, hand.y, r - 0.4, colors.glove, null);
    drawHand(ctx, hand.x, hand.y, r, colors);
    return hand;
  }

  function drawGroundShadow(ctx, ox, oy, pw, ph) {
    const g = ctx.createRadialGradient(ox + pw / 2, oy + ph, 0, ox + pw / 2, oy + ph, pw * 0.42);
    g.addColorStop(0, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(ox + pw / 2, oy + ph - 1, pw * 0.42, 6, 0, 0, PI * 2);
    ctx.fill();
  }

  function drawSideDepth(ctx, cx, shoulderY, hipY, pw, colors) {
    const h = hipY - shoulderY;
    fillEllipse(ctx, cx - pw * 0.04, shoulderY + h * 0.52, pw * BODY.hipW * 0.42, h * 0.44, 'rgba(0,0,0,0.07)', null);
  }

  function drawTorso(ctx, cx, shoulderY, hipY, pw, pose, profile) {
    const c = profile.palette;
    const leanX = (pose.lean || 0) * pw * 0.22;
    const h = hipY - shoulderY;
    drawTorsoSidePath(ctx, cx, shoulderY, hipY, pw, leanX);
    const grad = ctx.createLinearGradient(cx - pw * 0.2, shoulderY, cx + pw * 0.28, hipY);
    grad.addColorStop(0, c.suitDark);
    grad.addColorStop(0.45, c.suit);
    grad.addColorStop(1, c.suitLight);
    ctx.fillStyle = grad;
    ctx.fill();
    strokePath(ctx, c.outline, 2.2);
    const bellyMid = shoulderY + h * 0.58;
    fillEllipse(ctx, cx + pw * 0.15 + leanX * 0.35, bellyMid, pw * 0.13, h * 0.11, 'rgba(255,255,255,0.1)', null);
    fillRoundRect(ctx, cx + pw * 0.03 + leanX * 0.28, hipY - h * 0.07, pw * 0.19, Math.max(4, h * 0.055), 2.5, c.accent, c.outline, 1.2);

    if (profile.outfit === 'hood') {
      fillRoundRect(ctx, cx - pw * 0.12 + leanX, shoulderY - 5, pw * 0.34, 11, 5, c.suitDark, c.outline, 1.4);
    } else if (profile.outfit === 'elite') {
      fillCircle(ctx, cx + pw * 0.04 + leanX, shoulderY - 3, 3.5, c.accent, c.outline, 1.2);
    } else if (profile.outfit === 'blocker') {
      fillRoundRect(ctx, cx - pw * 0.14 + leanX, shoulderY + 2, pw * 0.38, hipY - shoulderY - 2, 5, c.suitDark, c.outline, 1.6);
    } else if (profile.outfit === 'bomber') {
      fillCircle(ctx, cx + pw * 0.06 + leanX, shoulderY - 7, 4, '#ffaa00', '#ff6600', 1.4);
    } else if (profile.outfit === 'duelist') {
      fillRoundRect(ctx, cx - pw * 0.16 + leanX, shoulderY + 6, 4, hipY - shoulderY - 8, 2, c.accent, null);
    }
  }

  function drawLeg(ctx, hip, footY, pose, side, lens, r, colors) {
    const thighAng = side === 'l' ? pose.lThigh : pose.rThigh;
    const kneeBend = side === 'l' ? pose.lKnee : pose.rKnee;
    const fkKnee = joint(hip.x, hip.y, lens.thigh, thighAng);
    const fkAnkle = joint(fkKnee.x, fkKnee.y, lens.calf, thighAng + kneeBend);
    const foot = { x: fkAnkle.x, y: footY - 2 };
    const knee = solveKneeIK(hip, foot, lens.thigh, lens.calf);
    const back = side === 'l';
    const suit = back ? colors.suitDark : colors.suit;
    const suitHi = back ? colors.suitDark : colors.suitLight;
    drawCapsule(ctx, hip.x, hip.y, knee.x, knee.y, r + (back ? 0 : 0.5), colors.suitDark, back ? null : colors.outline);
    drawCapsule(ctx, hip.x, hip.y, knee.x, knee.y, r, suit, back ? colors.outline : null);
    drawCapsule(ctx, knee.x, knee.y, foot.x, foot.y, r - 0.5, colors.suitDark, null);
    drawCapsule(ctx, knee.x, knee.y, foot.x, foot.y, r - 1, suitHi, null);
    drawFoot(ctx, foot.x, footY, lens.pw, colors);
    return { knee, ankle: foot, hand: foot };
  }

  function drawArm(ctx, shoulder, pose, side, lens, r, colors, back) {
    const upper = side === 'l' ? pose.lUpper : pose.rUpper;
    const elbowBend = side === 'l' ? pose.lElbow : pose.rElbow;
    const elbow = joint(shoulder.x, shoulder.y, lens.upper, upper);
    const foreAng = upper + elbowBend;
    const hand = joint(elbow.x, elbow.y, lens.fore, foreAng);
    const col = back ? colors.suitDark : colors.suit;
    const hi = back ? colors.suit : colors.suitLight;
    drawCapsule(ctx, shoulder.x, shoulder.y, elbow.x, elbow.y, r, col, back ? colors.outline : null);
    drawCapsule(ctx, elbow.x, elbow.y, hand.x, hand.y, r - 1, hi, null);
    drawHand(ctx, hand.x, hand.y, Math.max(3.5, r), colors);
    return { elbow, hand };
  }

  const SWORD_STYLES = {
    0: { blade: '#98a8b8', edge: '#eef4ff', guard: '#7a8088', grip: '#5a4030', pommel: '#888898', glow: null },
    1: { blade: '#b8c8d8', edge: '#ffffff', guard: '#b89060', grip: '#4a3828', pommel: '#c8a030', glow: null },
    2: { blade: '#d0dce8', edge: '#ffffff', guard: '#d8b048', grip: '#3a3028', pommel: '#ffd700', glow: 'rgba(255,215,0,0.18)' },
    3: { blade: '#382848', edge: '#aa88cc', guard: '#503868', grip: '#281830', pommel: '#aa44ff', glow: 'rgba(136,68,255,0.28)' },
  };

  const STAFF_STYLES = {
    fire: { wood: '#5a3820', woodHi: '#8a5830', orb: '#ff6600', core: '#ffee88', ring: '#ff8844' },
    ice: { wood: '#4a5878', woodHi: '#7a98b8', orb: '#66ccff', core: '#eefaff', ring: '#aaddff' },
    arc: { wood: '#483868', woodHi: '#7868a8', orb: '#cc88ff', core: '#ffffff', ring: '#eeddff' },
    dark: { wood: '#302040', woodHi: '#584878', orb: '#8844cc', core: '#ddbbff', ring: '#6622aa' },
    holy: { wood: '#6a5830', woodHi: '#a89050', orb: '#ffe680', core: '#fffacd', ring: '#ffd700' },
    nature: { wood: '#3a5828', woodHi: '#5a8840', orb: '#44cc66', core: '#ccffaa', ring: '#88ff99' },
  };

  function getSwordStyle(weapon) {
    const tier = weapon?.tier || 0;
    const name = (weapon?.name || '').toLowerCase();
    if (name.includes('obsidian') || name.includes('cleaver')) return SWORD_STYLES[3];
    if (name.includes('arcane')) return { ...SWORD_STYLES[2], glow: 'rgba(120,180,255,0.32)', edge: '#a8dcff' };
    if (name.includes('steel') || name.includes('blessed') || name.includes('veteran')) return SWORD_STYLES[2];
    if (name.includes('iron') || tier >= 1) return SWORD_STYLES[1];
    return SWORD_STYLES[Math.min(3, tier)] || SWORD_STYLES[0];
  }

  function swordSwingAngle(prog, heavy) {
    if (prog < 0.28) return lerp(-2.35, -1.75, easeIn(prog / 0.28));
    if (prog < 0.48) return lerp(-1.75, heavy ? 0.92 : 0.72, easeOut((prog - 0.28) / 0.2));
    return lerp(heavy ? 0.92 : 0.72, -0.28, ease((prog - 0.48) / 0.52));
  }

  function staffCastAngle(prog) {
    if (prog < 0.32) return lerp(-2.45, -1.55, easeIn(prog / 0.32));
    if (prog < 0.52) return lerp(-1.55, -0.32, easeOut((prog - 0.32) / 0.2));
    return lerp(-0.32, -0.85, ease((prog - 0.52) / 0.48));
  }

  function drawSwordModel(ctx, style, len, heavy, outline) {
    const bw = heavy ? 5.2 : 3.8;
    const gripLen = len * 0.24;
    const bladeLen = len * 0.76;
    fillRoundRect(ctx, -gripLen, -bw * 0.34, gripLen, bw * 0.68, 2, style.grip, outline, 1.2);
    fillCircle(ctx, -gripLen + 0.5, 0, bw * 0.42, style.pommel, outline, 1);
    fillRoundRect(ctx, -2.5, -bw * 0.92, 5, bw * 1.84, 2, style.guard, outline, 1.4);
    const grad = ctx.createLinearGradient(0, -bw * 0.5, bladeLen, bw * 0.5);
    grad.addColorStop(0, style.edge);
    grad.addColorStop(0.45, style.blade);
    grad.addColorStop(1, shiftColor(style.blade, -0.14));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -bw * 0.42);
    ctx.lineTo(bladeLen, -bw * 0.14);
    ctx.lineTo(bladeLen + bw * 0.55, 0);
    ctx.lineTo(bladeLen, bw * 0.14);
    ctx.lineTo(0, bw * 0.42);
    ctx.closePath();
    ctx.fill();
    if (outline) strokePath(ctx, outline, 1.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bladeLen * 0.1, 0);
    ctx.lineTo(bladeLen * 0.84, 0);
    ctx.stroke();
    if (style.glow) {
      fillEllipse(ctx, bladeLen * 0.52, 0, bladeLen * 0.34, bw * 0.75, style.glow, null);
    }
  }

  function drawStaffModel(ctx, style, len, charge, outline) {
    const shaftW = 3.2;
    const grad = ctx.createLinearGradient(-len * 0.15, 0, len * 0.85, 0);
    grad.addColorStop(0, style.wood);
    grad.addColorStop(0.5, style.woodHi);
    grad.addColorStop(1, style.wood);
    fillRoundRect(ctx, -len * 0.12, -shaftW * 0.5, len * 0.88, shaftW, 1.6, grad, outline, 1.2);
    fillRoundRect(ctx, len * 0.68, -shaftW * 0.7, len * 0.16, shaftW * 1.4, 2, shiftColor(style.wood, -0.08), outline, 1);
    const orbR = 5 + charge * 3;
    fillCircle(ctx, len * 0.82, 0, orbR + 3, style.ring, null);
    fillCircle(ctx, len * 0.82, 0, orbR, style.orb, outline, 1.4);
    fillCircle(ctx, len * 0.82 - 1, -1, orbR * 0.42, style.core, null);
    if (charge > 0.2) {
      fillCircle(ctx, len * 0.82, 0, orbR + 6 + charge * 8, `rgba(255,255,255,${0.08 + charge * 0.12})`, null);
    }
  }

  function drawSlashTrail(ctx, hand, ang, len, color, alpha) {
    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.rotate(ang);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.55, -0.9, 0.35);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawHipSword(ctx, cx, hipY, pw, weapon, colors, sway) {
    ctx.save();
    ctx.translate(cx - pw * 0.13 + (sway || 0) * 0.15, hipY - 3);
    ctx.rotate(0.68);
    drawSwordModel(ctx, getSwordStyle(weapon), pw * 0.6, false, colors.outline);
    ctx.restore();
  }

  function drawBeltSword(ctx, cx, hipY, pw, weapon, colors) {
    ctx.save();
    ctx.translate(cx + pw * 0.18, hipY - 5);
    ctx.rotate(0.42);
    drawSwordModel(ctx, getSwordStyle(weapon), pw * 0.44, false, colors.outline);
    ctx.restore();
  }

  function drawWeapon(ctx, hand, entity, pw, colors, profile) {
    if (entity.blocking) {
      fillRoundRect(ctx, hand.x - 10, hand.y - 18, 20, 22, 5, 'rgba(120,180,255,0.42)', colors.outline, 2);
      fillRoundRect(ctx, hand.x - 2, hand.y - 20, 4, 24, 2, colors.accent, colors.outline, 1.4);
      return;
    }

    if (entity.anim === 'cast' && entity.attackTimer > 0) {
      const max = entity.attackMax || 20;
      const prog = 1 - entity.attackTimer / max;
      const mt = entity.castMagicType || 'arc';
      const style = STAFF_STYLES[mt] || STAFF_STYLES.arc;
      const charge = prog < 0.52 ? prog / 0.52 : 1 - (prog - 0.52) / 0.48;
      const ang = staffCastAngle(prog);
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(ang);
      drawStaffModel(ctx, style, pw * 0.92, clamp(charge, 0, 1), colors.outline);
      if (prog > 0.3 && prog < 0.58) {
        const burst = (prog - 0.3) / 0.28;
        fillCircle(ctx, pw * 0.82, 0, 8 + burst * 14, `rgba(255,255,255,${0.15 * (1 - burst)})`, null);
        fillCircle(ctx, pw * 0.82, 0, 4 + burst * 6, style.core, null);
      }
      ctx.restore();
      return;
    }

    if ((entity.anim === 'attack' || entity.anim === 'heavy') && entity.attackTimer > 0) {
      const heavy = entity.anim === 'heavy';
      const max = entity.attackMax || (heavy ? 20 : 14);
      const prog = 1 - entity.attackTimer / max;
      const style = getSwordStyle(entity.weapon);
      const ang = swordSwingAngle(prog, heavy);
      const len = pw * (heavy ? 1.05 : 0.82);
      if (prog > 0.26 && prog < 0.5) {
        drawSlashTrail(ctx, hand, ang, len, heavy ? '#ffe680' : '#eef4ff', 0.35);
      }
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(ang);
      drawSwordModel(ctx, style, len, heavy, colors.outline);
      ctx.restore();
      return;
    }

    if (profile.outfit === 'bow') {
      ctx.beginPath();
      ctx.moveTo(hand.x + 6, hand.y - 14);
      ctx.quadraticCurveTo(hand.x + 2, hand.y, hand.x + 6, hand.y + 14);
      ctx.strokeStyle = '#8a6830';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hand.x + 5, hand.y - 12);
      ctx.lineTo(hand.x + 5, hand.y + 12);
      ctx.strokeStyle = '#eee';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      return;
    }

    if (profile.outfit === 'duelist') {
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(-0.15);
      drawSwordModel(ctx, SWORD_STYLES[1], pw * 0.72, false, colors.outline);
      ctx.restore();
      return;
    }

    if (profile.outfit === 'blocker') {
      fillRoundRect(ctx, hand.x - 10, hand.y - 12, 12, 16, 4, colors.suitLight, colors.outline, 1.6);
      return;
    }

    if (entity.weapon && (entity.weapon.tier || 0) >= 1) {
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(-0.2);
      drawSwordModel(ctx, getSwordStyle(entity.weapon), pw * 0.5, false, colors.outline);
      ctx.restore();
    }
  }

  function renderSide(ctx, ox, oy, pw, ph, entity, profile) {
    prepCtx(ctx);
    const pose = resolvePose(entity);
    const colors = profile.palette;
    const cx = ox + pw / 2 + (pose.sway || 0);
    const footY = oy + ph;
    const layout = layoutBody(pw, ph, profile, footY);
    const leanCx = cx + (pose.lean || 0) * pw * 0.06;
    const lens = {
      thigh: layout.thighLen,
      calf: layout.calfLen,
      foot: layout.footLen,
      upper: layout.upperArm,
      fore: layout.foreArm,
      pw,
    };

    const hipBack = { x: leanCx - pw * 0.07 + (pose.hipShift || 0) * 0.35, y: layout.hipY };
    const hipFront = { x: leanCx + pw * 0.05 + (pose.hipShift || 0), y: layout.hipY };
    const shBack = { x: leanCx - pw * 0.17 * profile.shoulder, y: layout.shoulderY + (pose.lean || 0) * 1.2 };
    const shFront = { x: leanCx + pw * 0.1 * profile.shoulder, y: layout.shoulderY + (pose.lean || 0) * 1.2 };

    drawGroundShadow(ctx, ox, oy, pw, ph);
    drawLeg(ctx, hipBack, footY, pose, 'l', lens, layout.limbR * 0.92, colors);
    drawArm(ctx, shBack, pose, 'l', lens, layout.armR * 0.94, colors, true);
    if (entity.weapon && !entity.blocking && entity.anim !== 'cast' && entity.anim !== 'attack' && entity.anim !== 'heavy') {
      drawHipSword(ctx, leanCx, layout.hipY, pw, entity.weapon, colors, pose.sway);
    }
    drawSideDepth(ctx, leanCx, layout.shoulderY, layout.hipY, pw, colors);
    drawTorso(ctx, leanCx, layout.shoulderY, layout.hipY, pw, pose, profile);
    fillRoundRect(ctx, leanCx - pw * 0.04, layout.shoulderY - 1, pw * 0.1, Math.max(5, layout.torsoH * 0.04), 3, colors.skin, colors.outline, 1.2);
    drawLeg(ctx, hipFront, footY, pose, 'r', lens, layout.limbR, colors);
    const front = drawArm(ctx, shFront, pose, 'r', lens, layout.armR, colors, false);
    const role = profile.enemyRole || profile.outfit;
    drawWeapon(ctx, front.hand, entity, pw, colors, { ...profile, outfit: role === 'bow' || role === 'duelist' || role === 'blocker' ? role : profile.outfit });
    drawHead(ctx, leanCx + pw * 0.03, layout.headY, pw, ph, profile, pose);
  }

  function renderFront(ctx, ox, oy, pw, ph, entity, profile) {
    prepCtx(ctx);
    const fp = frontStandingPose(entity.animTimer || 0, entity);
    const colors = profile.palette;
    const cx = ox + pw / 2;
    const footY = oy + ph;
    const breathe = 1 + (fp.breathe || 0) * 0.014;
    const layout = layoutBody(pw, ph, profile, footY, breathe);
    const headY = layout.headY + (fp.headBob || 0);

    drawGroundShadow(ctx, ox, oy, pw, ph);
    drawFrontLeg(ctx, cx - layout.legSpread, layout.hipY, footY, layout.limbR, layout.thighLen, layout.calfLen, fp.knee || 0.1, colors, true);
    drawFrontArm(ctx, cx - pw * 0.34 * profile.shoulder, layout.shoulderY, fp, colors, true, profile, pw, layout);
    drawTorsoFront(ctx, cx + (fp.lean || 0) * pw * 0.08, layout.shoulderY, layout.hipY, pw, breathe, profile);
    if (entity.weapon && entity.anim !== 'block' && entity.anim !== 'charge') {
      drawBeltSword(ctx, cx, layout.hipY, pw, entity.weapon, colors);
    }
    drawFrontLeg(ctx, cx + layout.legSpread, layout.hipY, footY, layout.limbR, layout.thighLen, layout.calfLen, fp.knee || 0.1, colors, false);
    const hand = drawFrontArm(ctx, cx + pw * 0.34 * profile.shoulder, layout.shoulderY, fp, colors, false, profile, pw, layout);
    drawHeadFront(ctx, cx, headY, pw, ph, profile);

    const role = profile.enemyRole || profile.outfit;
    if (role === 'bow') {
      ctx.beginPath();
      ctx.moveTo(hand.x + 6, hand.y - 14);
      ctx.quadraticCurveTo(hand.x + 2, hand.y, hand.x + 6, hand.y + 14);
      ctx.strokeStyle = '#8a6830';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (role === 'blocker' && (entity.blocking || (entity.anim || '') === 'block')) {
      fillRoundRect(ctx, cx - pw * BODY.hipW * 0.55, layout.shoulderY - 4, pw * BODY.hipW * 1.1, layout.hipY - layout.shoulderY + 8, 8, colors.suitLight, colors.outline, 2);
    } else if (role === 'duelist') {
      fillRoundRect(ctx, hand.x - 2, hand.y - 2, pw * 0.38, 5, 2.5, '#c0ccd8', colors.outline, 1.4);
    }
  }

  function render(ctx, ox, oy, pw, ph, entity, profile) {
    if (resolveView(entity) === 'front') {
      renderFront(ctx, ox, oy, pw, ph, entity, profile);
    } else {
      renderSide(ctx, ox, oy, pw, ph, entity, profile);
    }
  }

  function enemyAnimState(e) {
    const vx = e.vx || 0;
    const moving = Math.abs(vx) > 0.45;
    let anim = 'idle';
    if (e.flash > 0) anim = 'hurt';
    else if (e.blocking) anim = 'block';
    else if (moving) anim = 'run';
    return {
      kind: 'enemy',
      anim,
      animTimer: e.anim || 0,
      attackTimer: 0,
      flash: e.flash || 0,
      blocking: e.blocking,
      vx,
      vy: 0,
    };
  }

  function profileForPerson(look, enemyType) {
    return PROFILES.corrupted(look, enemyType || 'grunt');
  }

  function profileForEnemy(type, look) {
    if (look) return profileForPerson(look, type);
    const fn = PROFILES[type] || PROFILES.grunt;
    return typeof fn === 'function' ? fn(look) : fn;
  }

  return {
    render,
    renderFront,
    renderSide,
    resolveView,
    resolvePose,
    bodyBob,
    profileForEnemy,
    profileForPerson,
    enemyAnimState,
    PROFILES,
    shiftColor,
    corruptTint,
  };
})();
