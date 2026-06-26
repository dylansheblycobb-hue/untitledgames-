/* Lobby game thumbnails — crisp pixel previews */

(() => {
  'use strict';

  const C = window.Cartoon;

  function px(ctx, x, y, w, h, color) {
    C.px(ctx, x, y, w, h, color);
  }

  function drawWaveThumbnail(canvas) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    C.setup(ctx);
    ctx.clearRect(0, 0, W, H);

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#061208');
    sky.addColorStop(0.45, '#122818');
    sky.addColorStop(1, '#1e3820');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 12; i++) {
      px(ctx, (i * 14 + 3) % W, 8 + (i % 3) * 5, 1, 1, 'rgba(255,255,255,0.25)');
    }

    const groundY = 78;
    for (let tx = 0; tx < W; tx += 8) {
      px(ctx, tx, groundY, 8, 4, '#3a6840');
      px(ctx, tx, groundY + 4, 8, 4, '#2a5230');
    }
    px(ctx, 0, groundY + 8, W, H - groundY - 8, '#2a5230');

    C.drawHero(ctx, {
      x: 28, y: groundY - 62, w: 32, h: 108, facing: 1, anim: 'idle', animTimer: 0, race: 'human',
    }, { human: { color: '#deb887', body: '#6890b0', hair: '#3a5070', trim: '#aad4ff' } }, 0);
    C.drawEnemy(ctx, { x: 88, y: groundY - 66, w: 54, h: 66, type: 'grunt', anim: 0, flash: 0 }, 0);
    C.drawEnemy(ctx, { x: 130, y: groundY - 66, w: 54, h: 66, type: 'skirmisher', anim: 0, flash: 0 }, 0);
    C.drawBoss(ctx, { x: 118, y: groundY - 120, w: 118, h: 138, tutorial: true, anim: 0, bossId: 'training_golem' }, 0, {
      fill: C.fill, shadow: C.shadow,
    });

    px(ctx, 8, 6, 72, 18, 'rgba(10,10,20,0.75)');
    ctx.fillStyle = '#ffd700';
    ctx.font = '600 9px ' + C.FONT;
    ctx.fillText('WAVE', 14, 19);
  }

  function drawFamilyThumbnail(canvas) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    C.setup(ctx);
    ctx.clearRect(0, 0, W, H);

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#6ec4f0');
    sky.addColorStop(0.45, '#a8daf8');
    sky.addColorStop(1, '#d8eef8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    px(ctx, 118, 10, 10, 10, '#ffe680');
    px(ctx, 120, 12, 6, 6, '#fff4a8');
    C.drawCloud(ctx, 18, 18, 0.6);
    C.drawCloud(ctx, 96, 22, 0.5);

    const groundY = 76;
    for (let tx = 0; tx < W; tx += 8) {
      px(ctx, tx, groundY, 8, 4, '#5a9858');
      px(ctx, tx + 4, groundY + 4, 8, 4, '#4a8848');
    }
    px(ctx, 0, groundY + 8, W, H - groundY - 8, '#428838');

    const fam = [
      { x: 78, y: groundY - 28, w: 14, h: 28, skin: '#d4a878', body: '#4a78b0', trim: '#6a98c8', hair: '#3a2818', facing: 1, anim: 'idle', animTimer: 0 },
      { x: 94, y: groundY - 26, w: 13, h: 26, skin: '#e8b898', body: '#c86878', trim: '#e88898', hair: '#6a3820', longHair: true, facing: 1, anim: 'idle', animTimer: 0 },
      { x: 108, y: groundY - 22, w: 12, h: 22, skin: '#f0c8a0', body: '#68a868', trim: '#88c888', hair: '#d4a030', small: true, facing: 1, anim: 'idle', animTimer: 0 },
    ];
    fam.forEach(m => C.drawFamilyMember(ctx, m));

    px(ctx, 2, 2, 72, 16, 'rgba(255,248,235,0.88)');
    ctx.fillStyle = '#5a4030';
    ctx.font = '600 6px ' + C.FONT;
    ctx.fillText('untitled', 8, 10);
    ctx.fillStyle = '#e87888';
    ctx.fillText('family', 8, 16);
  }

  function drawSoonThumbnail(canvas) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    C.setup(ctx);
    ctx.clearRect(0, 0, W, H);

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a0018');
    sky.addColorStop(0.5, '#1a0830');
    sky.addColorStop(1, '#2a1048');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const groundY = 78;
    for (let tx = 0; tx < W; tx += 8) {
      px(ctx, tx, groundY, 8, 4, '#4a2868');
      px(ctx, tx, groundY + 4, 8, 4, '#381850');
    }

    px(ctx, 68, groundY - 32, 24, 28, 'rgba(20,10,40,0.9)');
    px(ctx, 76, groundY - 20, 8, 8, 'rgba(200,120,255,0.4)');

    ctx.fillStyle = 'rgba(200,120,255,0.35)';
    ctx.font = '700 18px ' + C.FONT;
    ctx.fillText('?', 74, groundY - 4);
    ctx.fillStyle = 'rgba(180,160,200,0.55)';
    ctx.font = '600 8px ' + C.FONT;
    ctx.fillText('Coming soon', 52, 24);
  }

  function initThumbnails() {
    if (!window.Cartoon) return;
    document.querySelectorAll('.game-thumb-canvas').forEach(canvas => {
      const type = canvas.dataset.thumb;
      if (type === 'wave') drawWaveThumbnail(canvas);
      else if (type === 'family') drawFamilyThumbnail(canvas);
      else if (type === 'soon') drawSoonThumbnail(canvas);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThumbnails);
  } else {
    initThumbnails();
  }
})();
